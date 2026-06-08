<?php
/*
 * =============================================================================
 *  historical_weather.php — Date-Range Historical Weather
 *
 *  Satisfies assessment requirement 2.1 CREATE:
 *  "Allow user(s) to enter both a location and a date range and output
 *   temperature for that location within that date range. Store all this
 *   information into a database."
 *
 *  REQUEST:
 *    GET /backend/api/historical_weather.php
 *       ?q=<location>
 *       &start_date=YYYY-MM-DD
 *       &end_date=YYYY-MM-DD
 *       &unit=F|C
 *       &cid=<client_uuid>
 *
 *  PIPELINE:
 *    1. Validate all parameters including date-range rules
 *    2. Geocode location (same Nominatim flow as weather.php)
 *    3. Call Open-Meteo Archive API (free historical data back to 1940)
 *    4. Save the search query to historical_searches table in MySQL
 *    5. Return daily temperatures + conditions to the React frontend
 *
 *  DATE RULES:
 *    - start_date must be on or before end_date
 *    - end_date must be at least 5 days in the past (archive data lag)
 *    - start_date must be on or after 1940-01-01 (Open-Meteo archive limit)
 *    - Maximum range is 90 days (keeps API responses a manageable size)
 *
 *  RESPONSE (success):
 *    { success:true, location:{…}, days:[{date, high, low, wmoCode, condition, precip}…],
 *      unit, unitSymbol, startDate, endDate }
 *  RESPONSE (error):
 *    { success:false, error:"message" }
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/db.php';
require_once 'helpers.php';


/* =============================================================================
 *  STEP 1 — Read and validate parameters
 * ============================================================================= */

$query     = trim($_GET['q']          ?? '');
$startDate = trim($_GET['start_date'] ?? '');
$endDate   = trim($_GET['end_date']   ?? '');
$unit      = strtoupper(trim($_GET['unit'] ?? 'F'));
$cid       = trim($_GET['cid']        ?? '');

/* Basic presence checks */
if ($query === '' || $startDate === '' || $endDate === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'q, start_date, and end_date are all required.']);
    exit;
}

if (!in_array($unit, ['F', 'C'], true)) { $unit = 'F'; }
$cid = ($cid !== '' && mb_strlen($cid) <= 36) ? $cid : 'anonymous';

/* Validate date formats (must be YYYY-MM-DD) */
$startTs = strtotime($startDate);
$endTs   = strtotime($endDate);

if ($startTs === false || $endTs === false ||
    !preg_match('/^\d{4}-\d{2}-\d{2}$/', $startDate) ||
    !preg_match('/^\d{4}-\d{2}-\d{2}$/', $endDate)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Dates must be in YYYY-MM-DD format.']);
    exit;
}

/* start must be before or equal to end */
if ($startTs > $endTs) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Start date must be on or before end date.']);
    exit;
}

/* end date must be at least 5 days ago (archive data takes time to be published) */
$latestAllowed = strtotime('-5 days');
if ($endTs > $latestAllowed) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'error'   => 'End date must be at least 5 days in the past. '
                   . 'Historical data is not available for very recent dates.',
    ]);
    exit;
}

/* start date must be on or after 1940-01-01 (Open-Meteo archive limit) */
if ($startTs < strtotime('1940-01-01')) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Start date cannot be before 1940-01-01.']);
    exit;
}

/* Cap range at 90 days to keep responses fast */
$daysDiff = (int) round(($endTs - $startTs) / 86400);
if ($daysDiff > 90) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Date range cannot exceed 90 days.']);
    exit;
}


/* =============================================================================
 *  STEP 2 — Geocode the location (same flow as weather.php)
 * ============================================================================= */

$lat      = null;
$lon      = null;
$cityName = '';
$region   = '';
$country  = '';

/* Detect GPS coordinates "lat, lon" */
if (preg_match('/^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/', $query, $m)) {
    $lat  = (float) $m[1];
    $lon  = (float) $m[2];
    $rev  = fetchJson('https://nominatim.openstreetmap.org/reverse?lat=' . $lat . '&lon=' . $lon . '&format=json');
    if ($rev && isset($rev['address'])) {
        $a        = $rev['address'];
        $cityName = $a['city'] ?? $a['town'] ?? $a['village'] ?? $a['county'] ?? "({$lat}, {$lon})";
        $region   = $a['state']   ?? '';
        $country  = $a['country'] ?? '';
    } else {
        $cityName = "({$lat}, {$lon})";
    }
} else {
    /* Text query → Nominatim */
    $geo = fetchJson('https://nominatim.openstreetmap.org/search?q=' . urlencode($query) . '&format=json&limit=1&addressdetails=1');

    /* null = network/cURL failure; [] = valid response but no results */
    if ($geo === null) {
        http_response_code(502);
        echo json_encode(['success' => false, 'error' => 'Geocoding service unreachable. Please try again in a moment.']);
        exit;
    }
    if (empty($geo)) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => "Location not found: \"{$query}\". Try a city name or GPS coordinates like \"40.71, -74.00\"."]);
        exit;
    }
    $place    = $geo[0];
    $lat      = (float) $place['lat'];
    $lon      = (float) $place['lon'];
    $a        = $place['address'] ?? [];
    $cityName = $a['city'] ?? $a['town'] ?? $a['village'] ?? $a['county'] ?? explode(',', $place['display_name'])[0];
    $region   = $a['state']   ?? '';
    $country  = $a['country'] ?? '';
}


/* =============================================================================
 *  STEP 3 — Fetch historical data from Open-Meteo Archive API
 *
 *  This endpoint provides historical weather data back to 1940.
 *  Fields requested:
 *    temperature_2m_max / min — daily high and low
 *    weather_code             — WMO code for the day's dominant condition
 *    precipitation_sum        — total precipitation in mm for the day
 * ============================================================================= */

$tempUnit = ($unit === 'F') ? 'fahrenheit' : 'celsius';

$archiveUrl = 'https://archive-api.open-meteo.com/v1/archive'
            . '?latitude='         . $lat
            . '&longitude='        . $lon
            . '&start_date='       . $startDate
            . '&end_date='         . $endDate
            . '&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum'
            . '&temperature_unit=' . $tempUnit
            . '&precipitation_unit=mm'
            . '&timezone=auto';

$raw = fetchJson($archiveUrl);

if (!$raw || !isset($raw['daily']['time'])) {
    http_response_code(502);
    echo json_encode(['success' => false, 'error' => 'Historical weather data unavailable. Please try again.']);
    exit;
}

$daily = $raw['daily'];
$count = count($daily['time']);


/* =============================================================================
 *  STEP 4 — Format the daily rows
 * ============================================================================= */

$days = [];
for ($i = 0; $i < $count; $i++) {
    $wmoCode = (int) ($daily['weather_code'][$i] ?? 0);
    $days[]  = [
        'date'      => $daily['time'][$i],
        'high'      => round($daily['temperature_2m_max'][$i] ?? 0),
        'low'       => round($daily['temperature_2m_min'][$i] ?? 0),
        'wmoCode'   => $wmoCode,
        'condition' => getWeatherCondition($wmoCode, 1),  // isDay=1 for daily summary
        'precip'    => round($daily['precipitation_sum'][$i] ?? 0, 1),  // mm
    ];
}


/* =============================================================================
 *  STEP 5 — Save the search query to MySQL (CREATE / CRUD)
 *
 *  We save the search PARAMETERS (who searched, what, when) — not the daily
 *  results.  Results are always re-fetched fresh from Open-Meteo when needed.
 *  This is the DB persistence required by assessment section 2.1.
 * ============================================================================= */

$stmt = $conn->prepare(
    'INSERT INTO historical_searches
        (client_id, query, city_name, region, country, latitude, longitude,
         start_date, end_date, unit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
$lat4 = round($lat, 4);
$lon4 = round($lon, 4);
$stmt->bind_param(
    'sssssddss' . 's',
    $cid, $query, $cityName, $region, $country, $lat4, $lon4,
    $startDate, $endDate, $unit
);
$stmt->execute();


/* =============================================================================
 *  STEP 6 — Return the response
 * ============================================================================= */

echo json_encode([
    'success'    => true,
    'location'   => [
        'city'    => $cityName,
        'region'  => $region,
        'country' => $country,
    ],
    'days'       => $days,
    'unit'       => $unit,
    'unitSymbol' => ($unit === 'F') ? '°F' : '°C',
    'startDate'  => $startDate,
    'endDate'    => $endDate,
]);

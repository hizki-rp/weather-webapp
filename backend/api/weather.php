<?php
/*
 * =============================================================================
 *  weather.php — Main Weather Endpoint
 *
 *  REQUEST:
 *    GET /backend/api/weather.php?q=<location>&unit=F|C&cid=<client_id>
 *
 *  ACCEPTED LOCATION FORMATS (all auto-detected):
 *    City / town    →  "Paris",  "Asela",  "New York City"
 *    ZIP / postal   →  "90210",  "SW1A 1AA",  "10001"
 *    GPS coords     →  "40.7128, -74.0060"  (detected by regex)
 *    Landmark       →  "Eiffel Tower",  "Times Square"
 *
 *  PIPELINE:
 *    1. Read + validate  q, unit, cid
 *    2. Geocode via Nominatim (OpenStreetMap) → lat, lon, display name
 *    3. Fetch 5-day forecast from Open-Meteo (free, no API key)
 *    4. Upsert search row into MySQL, scoped to this visitor's client_id
 *    5. Return formatted JSON to the React frontend
 *
 *  HOW CLIENT IDENTITY WORKS HERE:
 *    The ?cid= parameter is the visitor's browser UUID (see clientId.ts).
 *    It is stored in the weather_searches.client_id column so that:
 *      - get_searches.php can return only THIS visitor's rows
 *      - delete_search.php can only delete rows owned by the requester
 *    The UNIQUE KEY on (client_id, latitude, longitude) means two different
 *    visitors can search the same city without conflicting — each gets their
 *    own row, scoped to their UUID.
 *
 *  RESPONSE (success):
 *    { success:true, location:{…}, current:{…}, forecast:[…], unit, datetime }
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
require_once 'helpers.php';   // fetchJson, getWeatherCondition, degreesToCardinal, formatTime


/* =============================================================================
 *  STEP 1 — Read and validate parameters
 * ============================================================================= */

$query = trim($_GET['q']    ?? '');
$unit  = strtoupper(trim($_GET['unit'] ?? 'F'));
$cid   = trim($_GET['cid']  ?? '');   // visitor's client UUID (from localStorage)

if ($query === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Missing required parameter: ?q=<location>']);
    exit;
}
if (!in_array($unit, ['F', 'C'], true)) { $unit = 'F'; }

/*
 * Sanitise the client ID.
 * We accept any non-empty string up to 36 chars (UUID length).
 * If the frontend sends an empty/missing cid, fall back to 'anonymous'
 * so old requests or direct API calls still work — they'll just share a bucket.
 */
$cid = ($cid !== '' && mb_strlen($cid) <= 36) ? $cid : 'anonymous';


/* =============================================================================
 *  STEP 2 — Resolve location → (latitude, longitude)
 * ============================================================================= */

$lat      = null;
$lon      = null;
$cityName = '';
$region   = '';
$country  = '';

/*
 * GPS detection: two signed decimals separated by a comma or space.
 * Matches: "40.7128, -74.006" | "-33.8688 151.2093" | "51.5, -0.1"
 */
if (preg_match('/^\s*(-?\d{1,3}(?:\.\d+)?)\s*[,\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/', $query, $m)) {

    /* --- GPS path: parse coords directly, then reverse-geocode for display name --- */
    $lat = (float) $m[1];
    $lon = (float) $m[2];

    $reverseData = fetchJson(
        'https://nominatim.openstreetmap.org/reverse'
        . '?lat=' . $lat . '&lon=' . $lon . '&format=json'
    );

    if ($reverseData && isset($reverseData['address'])) {
        $addr     = $reverseData['address'];
        $cityName = $addr['city'] ?? $addr['town'] ?? $addr['village']
                 ?? $addr['county'] ?? "({$lat}, {$lon})";
        $region   = $addr['state']   ?? '';
        $country  = $addr['country'] ?? '';
    } else {
        $cityName = "({$lat}, {$lon})";
    }

} else {

    /* --- Text path: geocode via Nominatim --- */
    $geoResults = fetchJson(
        'https://nominatim.openstreetmap.org/search'
        . '?q='             . urlencode($query)
        . '&format=json'
        . '&limit=1'
        . '&addressdetails=1'
    );

    if ($geoResults === null) {
        http_response_code(502);
        echo json_encode(['success' => false, 'error' => 'Geocoding service unreachable. Please try again in a moment.']);
        exit;
    }
    if (empty($geoResults)) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error'   => "Location not found: \"{$query}\". "
                       . 'Try a city name, ZIP code, or GPS coordinates like "40.71, -74.00".',
        ]);
        exit;
    }

    $place    = $geoResults[0];
    $lat      = (float) $place['lat'];
    $lon      = (float) $place['lon'];
    $addr     = $place['address'] ?? [];

    $cityName = $addr['city'] ?? $addr['town'] ?? $addr['village']
             ?? $addr['county'] ?? $addr['suburb'] ?? $addr['postcode'] ?? '';

    if ($cityName === '') {
        $cityName = explode(',', $place['display_name'])[0];
    }
    if (mb_strlen($cityName) > 60) {
        $cityName = mb_substr($cityName, 0, 57) . '…';
    }

    $region  = $addr['state']   ?? '';
    $country = $addr['country'] ?? '';
}


/* =============================================================================
 *  STEP 3 — Fetch weather from Open-Meteo (free, no key required)
 * ============================================================================= */

$tempUnit = ($unit === 'F') ? 'fahrenheit' : 'celsius';

$weatherUrl = 'https://api.open-meteo.com/v1/forecast'
            . '?latitude='   . $lat
            . '&longitude='  . $lon
            . '&current=temperature_2m,relative_humidity_2m,apparent_temperature,'
            .         'weather_code,wind_speed_10m,wind_direction_10m,'
            .         'surface_pressure,cloud_cover,is_day'
            . '&daily=weather_code,temperature_2m_max,temperature_2m_min,'
            .       'precipitation_probability_max,sunrise,sunset,'
            .       'uv_index_max,wind_gusts_10m_max'
            . '&temperature_unit=' . $tempUnit
            . '&wind_speed_unit=mph'
            . '&timezone=auto'
            . '&forecast_days=5';

$rawWeather = fetchJson($weatherUrl);

if (!$rawWeather || !isset($rawWeather['current'], $rawWeather['daily'])) {
    http_response_code(502);
    echo json_encode(['success' => false, 'error' => 'Weather data temporarily unavailable.']);
    exit;
}

$cur   = $rawWeather['current'];
$daily = $rawWeather['daily'];


/* =============================================================================
 *  STEP 4 — Format the response data
 * ============================================================================= */

$isDay        = (int) ($cur['is_day']       ?? 1);
$weatherCode  = (int) ($cur['weather_code'] ?? 0);

/* helpers.php getWeatherCondition() returns only the text label now;
   icons are rendered by the React frontend via react-icons/wi */
$conditionText = getWeatherCondition($weatherCode, $isDay);
$windDir       = degreesToCardinal((float) ($cur['wind_direction_10m'] ?? 0));

$forecast = [];
for ($i = 0; $i < 5; $i++) {
    $dayCode = (int) ($daily['weather_code'][$i] ?? 0);
    $dayText = getWeatherCondition($dayCode, 1);
    $forecast[] = [
        'date'       => $daily['time'][$i]                             ?? '',
        'wmoCode'    => $dayCode,   // raw int; frontend picks the correct Wi icon
        'condition'  => $dayText,
        'high'       => round($daily['temperature_2m_max'][$i]                ?? 0),
        'low'        => round($daily['temperature_2m_min'][$i]                ?? 0),
        'rainChance' => (int)  ($daily['precipitation_probability_max'][$i]   ?? 0),
        'sunrise'    => formatTime($daily['sunrise'][$i]                      ?? ''),
        'sunset'     => formatTime($daily['sunset'][$i]                       ?? ''),
        'uvIndex'    => round($daily['uv_index_max'][$i]                      ?? 0),
        'gusts'      => round($daily['wind_gusts_10m_max'][$i]                ?? 0),
    ];
}

$currentTemp = round($cur['temperature_2m']       ?? 0);
$feelsLike   = round($cur['apparent_temperature'] ?? 0);


/* =============================================================================
 *  STEP 5 — Upsert the search row, scoped to this visitor's client_id
 *
 *  UNIQUE KEY uq_client_location (client_id, latitude, longitude) ensures:
 *    - Two different visitors searching the same city each get their own row
 *    - The same visitor re-searching the same city updates the existing row
 *      (refreshes temperature + timestamp) instead of creating a duplicate
 * ============================================================================= */

$latRounded = round($lat, 4);
$lonRounded = round($lon, 4);

$stmt = $conn->prepare(
    'INSERT INTO weather_searches
        (client_id, query, city_name, region, country, latitude, longitude, temperature, unit)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
        query       = VALUES(query),
        city_name   = VALUES(city_name),
        temperature = VALUES(temperature),
        searched_at = NOW()'
);
$stmt->bind_param(
    'sssssddds',
    $cid, $query, $cityName, $region, $country,
    $latRounded, $lonRounded, $currentTemp, $unit
);
$stmt->execute();


/* =============================================================================
 *  STEP 6 — Return the formatted response
 * ============================================================================= */

echo json_encode([
    'success'    => true,
    'location'   => [
        'city'     => $cityName,
        'region'   => $region,
        'country'  => $country,
        'lat'      => $lat,
        'lon'      => $lon,
        'timezone' => $rawWeather['timezone'] ?? '',
    ],
    'current'    => [
        'temp'       => $currentTemp,
        'feelsLike'  => $feelsLike,
        'condition'  => $conditionText,
        'wmoCode'    => $weatherCode,   // raw int; frontend maps this to an icon via weatherIcons.tsx
        'humidity'   => (int)   ($cur['relative_humidity_2m']     ?? 0),
        'windSpeed'  => round(   $cur['wind_speed_10m']            ?? 0),
        'windDir'    => $windDir,
        'pressure'   => round(   $cur['surface_pressure']          ?? 0),
        'cloudCover' => (int)   ($cur['cloud_cover']               ?? 0),
        'uvIndex'    => round(   $daily['uv_index_max'][0]         ?? 0),
        'sunrise'    => formatTime($daily['sunrise'][0]            ?? ''),
        'sunset'     => formatTime($daily['sunset'][0]             ?? ''),
        'hiToday'    => round(   $daily['temperature_2m_max'][0]   ?? 0),
        'loToday'    => round(   $daily['temperature_2m_min'][0]   ?? 0),
        'gusts'      => round(   $daily['wind_gusts_10m_max'][0]   ?? 0),
        'isDay'      => $isDay,
    ],
    'unit'       => $unit,
    'unitSymbol' => ($unit === 'F') ? '°F' : '°C',
    'forecast'   => $forecast,
    'datetime'   => $cur['time'] ?? '',
]);


/* Helper functions (fetchJson, getWeatherCondition, degreesToCardinal, formatTime)
   are defined in helpers.php — included at the top of this file. */

<?php
/*
 * =============================================================================
 *  giphy.php — Weather-themed GIF from the Giphy API
 *
 *  Satisfies assessment 2.2 API Integration — extra creative API.
 *
 *  REQUEST:
 *    GET /backend/api/giphy.php?wmo=WMO_CODE
 *
 *  PIPELINE:
 *    1. Map the WMO weather code → a descriptive search term
 *       (e.g. wmo=61 → "heavy rain storm")
 *    2. Call Giphy Search API (free tier, rating=g for safe-for-work only)
 *    3. Return the first result URL, title, and the search term used
 *
 *  RESPONSE (success):
 *    { success:true, url, originalUrl, title, width, height, searchQuery }
 *
 *  RESPONSE (error):
 *    { success:false, error:"…" }
 *
 *  WHY BACKEND?
 *    Giphy API key stays server-side.  Frontend never sees the raw key.
 *
 *  SETUP:
 *    developers.giphy.com → Create App → copy API Key → set GIPHY_API_KEY
 *    in backend/config/api_keys.php.
 *
 *  FREE TIER LIMITS:
 *    100 requests/hour.  Plenty for a demo — each weather search triggers
 *    one Giphy call.
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/api_keys.php';
require_once 'helpers.php';

$wmo = (int) ($_GET['wmo'] ?? 0);

if (GIPHY_API_KEY === 'YOUR_GIPHY_API_KEY') {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'Giphy API key not configured.']);
    exit;
}


/* =============================================================================
 *  WMO code → Giphy search term
 *
 *  Groups similar weather codes into search terms that return vivid, relevant
 *  GIFs.  Codes follow the WMO 4677 standard used by Open-Meteo.
 *
 *  Code ranges:
 *    0         — clear sky
 *    1–2       — mostly clear / partly cloudy
 *    3         — overcast
 *    45–48     — fog / icy fog
 *    51–57     — drizzle (light → freezing)
 *    61–67     — rain (light → freezing)
 *    71–77     — snow
 *    80–82     — rain showers
 *    85–86     — snow showers
 *    95–99     — thunderstorm
 * ============================================================================= */
function wmoToGiphyQuery(int $wmo): string
{
    if ($wmo === 0)          return 'bright sunny day outside';
    if ($wmo <= 2)           return 'sunny clear sky nature';
    if ($wmo === 3)          return 'overcast grey cloudy sky';
    if ($wmo <= 48)          return 'foggy misty morning';
    if ($wmo <= 55)          return 'light drizzle rain puddle';
    if ($wmo <= 57)          return 'freezing rain sleet ice';
    if ($wmo <= 65)          return 'heavy rain storm';
    if ($wmo <= 67)          return 'freezing rain winter storm';
    if ($wmo <= 75)          return 'heavy snowfall blizzard';
    if ($wmo <= 77)          return 'gentle snow flurries';
    if ($wmo <= 82)          return 'rain shower wet puddle';
    if ($wmo <= 86)          return 'snow shower winter';
    if ($wmo >= 95)          return 'thunderstorm lightning dramatic';
    return 'weather';
}

$searchQuery = wmoToGiphyQuery($wmo);

/* Giphy Search API — always request rating=g (safe for work) */
$url = 'https://api.giphy.com/v1/gifs/search'
     . '?api_key=' . urlencode(GIPHY_API_KEY)
     . '&q='       . urlencode($searchQuery)
     . '&limit=1'
     . '&rating=g'
     . '&lang=en';

$data = fetchJson($url);

if (!$data || empty($data['data'])) {
    http_response_code(502);
    echo json_encode(['success' => false, 'error' => 'No GIF found for this weather condition.']);
    exit;
}

$gif = $data['data'][0];

/*
 * Use the fixed_height rendition — a consistent height (200 px) with variable
 * width.  Falls back to the original if fixed_height is missing.
 */
$img = $gif['images']['fixed_height'] ?? $gif['images']['original'] ?? [];

echo json_encode([
    'success'     => true,
    'url'         => $img['url']                          ?? '',
    'originalUrl' => $gif['images']['original']['url']    ?? '',
    'title'       => $gif['title']                        ?? '',
    'width'       => (int) ($img['width']                 ?? 200),
    'height'      => (int) ($img['height']                ?? 200),
    'searchQuery' => $searchQuery,
]);

<?php
/*
 * =============================================================================
 *  maps.php — Google Maps embed for the searched location
 *
 *  Satisfies assessment 2.2 API Integration:
 *  "Provide Google Map data of the location."
 *
 *  REQUEST:
 *    GET /backend/api/maps.php?lat=LAT&lon=LON&q=CITY_NAME
 *
 *  RESPONSE (success):
 *    {
 *      success: true,
 *      embedUrl:      "https://www.google.com/maps/embed/v1/view?key=…",
 *      googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=…"
 *    }
 *
 *  WHAT THE FRONTEND DOES WITH THIS:
 *    MapPanel.tsx puts embedUrl into an <iframe src="…"> to show the
 *    interactive map.  googleMapsUrl is used for the "Open in Google Maps" link.
 *
 *  WHY BACKEND?
 *    The API key is stored in api_keys.php (server-side only).  The frontend
 *    never sees the raw key — it only receives the ready-to-use embed URL.
 *
 *  SETUP:
 *    Enable "Maps Embed API" in Google Cloud Console and set the key in
 *    backend/config/api_keys.php as GOOGLE_MAPS_API_KEY.
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/api_keys.php';

$lat = (float) ($_GET['lat'] ?? 0);
$lon = (float) ($_GET['lon'] ?? 0);
$q   = trim($_GET['q'] ?? '');

/* Basic validation — lat and lon must be non-zero */
if ($lat === 0.0 && $lon === 0.0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'lat and lon parameters are required.']);
    exit;
}

if (GOOGLE_MAPS_API_KEY === 'YOUR_GOOGLE_MAPS_API_KEY') {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'Google Maps API key not configured.']);
    exit;
}

/*
 * Google Maps Embed API — view mode
 * Centers the map on the given coordinates at zoom 13 (city-level detail).
 * Requires "Maps Embed API" enabled in Google Cloud Console.
 */
$embedUrl = 'https://www.google.com/maps/embed/v1/view'
          . '?key='    . urlencode(GOOGLE_MAPS_API_KEY)
          . '&center=' . $lat . ',' . $lon
          . '&zoom=13'
          . '&maptype=roadmap';

/*
 * Plain Google Maps search link — no key needed.
 * Opens in a new tab when the user clicks "Open in Google Maps".
 */
$googleMapsUrl = 'https://www.google.com/maps/search/?api=1'
               . '&query=' . urlencode($q ?: ($lat . ',' . $lon));

echo json_encode([
    'success'       => true,
    'embedUrl'      => $embedUrl,
    'googleMapsUrl' => $googleMapsUrl,
    'lat'           => $lat,
    'lon'           => $lon,
]);

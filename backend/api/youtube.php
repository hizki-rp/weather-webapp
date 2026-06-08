<?php
/*
 * =============================================================================
 *  youtube.php — Weather-related YouTube videos for the searched location
 *
 *  Satisfies assessment 2.2 API Integration:
 *  "Provide Youtube videos of the location user chose."
 *
 *  REQUEST:
 *    GET /backend/api/youtube.php?location=CITY&condition=CONDITION_TEXT
 *
 *  PIPELINE:
 *    1. Build a targeted query: "<condition> weather <city>"
 *       (e.g. "Heavy rain weather Paris" → local weather news / forecasts)
 *    2. Call YouTube Data API v3 search endpoint
 *    3. Return up to 3 results: [{ videoId, title, description, thumbnail, channelTitle }]
 *
 *  WHAT THE FRONTEND DOES WITH THIS:
 *    YoutubePanel.tsx shows video thumbnails.  Clicking one expands an
 *    <iframe src="https://www.youtube.com/embed/VIDEO_ID"> — no API key needed
 *    for the embed itself, so the key never reaches the browser.
 *
 *  WHY BACKEND?
 *    YouTube API key is stored server-side in api_keys.php.  The frontend
 *    only receives video IDs and metadata, never the raw key.
 *
 *  SETUP:
 *    Enable "YouTube Data API v3" in Google Cloud Console and set
 *    YOUTUBE_API_KEY in backend/config/api_keys.php.
 *
 *  QUOTA:
 *    Free tier: 10,000 units/day.  One search = 100 units → 100 searches/day.
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/api_keys.php';
require_once 'helpers.php';

$location  = trim($_GET['location']  ?? '');
$condition = trim($_GET['condition'] ?? 'weather');

if ($location === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'location parameter is required.']);
    exit;
}

if (YOUTUBE_API_KEY === 'YOUR_YOUTUBE_API_KEY') {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'YouTube API key not configured.']);
    exit;
}

/*
 * Build the search query.
 * Adding "weather" and the condition keeps results focused on weather news/forecasts.
 * Example: "Clear sky weather Tokyo" → Tokyo weather forecasts and news videos.
 */
$q = $condition . ' weather ' . $location;

$url = 'https://www.googleapis.com/youtube/v3/search'
     . '?part=snippet'
     . '&q='                . urlencode($q)
     . '&type=video'
     . '&maxResults=3'
     . '&relevanceLanguage=en'
     . '&safeSearch=moderate'
     . '&key='              . urlencode(YOUTUBE_API_KEY);

$data = fetchJson($url);

if (!$data || !isset($data['items'])) {
    http_response_code(502);
    echo json_encode(['success' => false, 'error' => 'Could not fetch YouTube results. Check your API key and quota.']);
    exit;
}

/*
 * Map each YouTube item to a minimal shape.
 * description is truncated at 120 chars to keep the response small.
 * Items without a videoId are filtered out (YouTube sometimes returns
 * channel or playlist results even with type=video).
 */
$videos = [];
foreach ($data['items'] as $item) {
    $videoId = $item['id']['videoId'] ?? '';
    if ($videoId === '') continue;

    $snippet = $item['snippet'] ?? [];
    $videos[] = [
        'videoId'      => $videoId,
        'title'        => $snippet['title']                                    ?? '',
        'description'  => mb_substr($snippet['description'] ?? '', 0, 120),
        'thumbnail'    => $snippet['thumbnails']['medium']['url']              ?? '',
        'channelTitle' => $snippet['channelTitle']                             ?? '',
        'publishedAt'  => $snippet['publishedAt']                              ?? '',
    ];
}

echo json_encode([
    'success'     => true,
    'videos'      => $videos,
    'searchQuery' => $q,
]);

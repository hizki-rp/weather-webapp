<?php
/*
 * =============================================================================
 *  get_searches.php — Return this visitor's recent searches
 *
 *  REQUEST:
 *    GET /backend/api/get_searches.php?cid=<client_id>
 *
 *  RESPONSE:
 *    { "success": true, "searches": [ { id, cityName, temperature, … }, … ] }
 *
 *  HOW VISITOR ISOLATION WORKS:
 *    The WHERE client_id = ? clause ensures each visitor only receives their
 *    own rows.  Two people sitting at different computers, both searching
 *    "Paris", will each see only their own "Paris" entry — not each other's.
 *
 *    If no cid is sent (or it's empty), we fall back to 'anonymous' which
 *    returns rows that were saved without a client ID (backward compat).
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/db.php';

/* Read and sanitise the client ID */
$cid = trim($_GET['cid'] ?? '');
$cid = ($cid !== '' && mb_strlen($cid) <= 36) ? $cid : 'anonymous';

/*
 * Return only the rows belonging to this visitor's client ID.
 * ORDER BY searched_at DESC puts the newest search at the top.
 * LIMIT 10 keeps the sidebar compact.
 */
$stmt = $conn->prepare(
    'SELECT   id, query, city_name, region, country,
              temperature, unit, searched_at
     FROM     weather_searches
     WHERE    client_id = ?
     ORDER BY searched_at DESC
     LIMIT    10'
);
$stmt->bind_param('s', $cid);
$stmt->execute();
$result = $stmt->get_result();

if ($result === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Query failed: ' . $conn->error]);
    exit;
}

$searches = [];
while ($row = $result->fetch_assoc()) {
    $searches[] = [
        'id'          => (int) $row['id'],
        'query'       =>       $row['query'],
        'cityName'    =>       $row['city_name'],
        'region'      =>       $row['region'],
        'country'     =>       $row['country'],
        'temperature' => (int) $row['temperature'],
        'unit'        =>       $row['unit'],
        'searchedAt'  =>       $row['searched_at'],
    ];
}

echo json_encode(['success' => true, 'searches' => $searches]);

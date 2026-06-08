<?php
/*
 * =============================================================================
 *  delete_search.php — Delete one of this visitor's search rows
 *
 *  REQUEST:
 *    POST /backend/api/delete_search.php
 *    Content-Type: application/json
 *    Body: { "id": 5, "cid": "<client_uuid>" }
 *
 *  RESPONSE (success):  { "success": true, "deleted": 5 }
 *  RESPONSE (not found / wrong owner): HTTP 404
 *  RESPONSE (bad input): HTTP 400
 *
 *  HOW OWNERSHIP IS ENFORCED:
 *    The DELETE statement includes AND client_id = ? — so a row is only
 *    deleted when BOTH conditions are met:
 *      1. The id matches the row's primary key
 *      2. The client_id matches the requester's UUID
 *
 *    If visitor B somehow guesses visitor A's row id and sends a delete
 *    request, affected_rows will be 0 (because their cid doesn't match)
 *    and a 404 is returned.  Visitor A's data stays intact.
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/db.php';

$body = json_decode(file_get_contents('php://input'), true);
$id   = isset($body['id'])  ? (int) $body['id']  : 0;
$cid  = isset($body['cid']) ? trim($body['cid'])  : '';

if ($id <= 0) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid or missing "id".']);
    exit;
}

$cid = ($cid !== '' && mb_strlen($cid) <= 36) ? $cid : 'anonymous';

/*
 * AND client_id = ? is the security check.
 * Without it, any visitor who guesses a row id could delete it.
 */
$stmt = $conn->prepare(
    'DELETE FROM weather_searches WHERE id = ? AND client_id = ?'
);
$stmt->bind_param('is', $id, $cid);
$stmt->execute();

if ($stmt->affected_rows === 0) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error'   => "Row {$id} not found or does not belong to this session.",
    ]);
    exit;
}

echo json_encode(['success' => true, 'deleted' => $id]);

<?php
/*
 * =============================================================================
 *  delete_user.php — Delete a user profile (ownership-verified)
 *
 *  REQUEST:
 *    POST /backend/api/delete_user.php
 *    Content-Type: application/json
 *    Body: { "id": 5, "cid": "<client_uuid>" }
 *
 *  RESPONSE (success):  { "success": true, "deleted": 5 }
 *  RESPONSE (not found / wrong owner): HTTP 404
 *
 *  HOW OWNERSHIP IS ENFORCED:
 *    The DELETE includes AND client_id = ? so a user can only delete
 *    their own profile — guessing someone else's id won't work because
 *    their client_id won't match.
 *
 *    The weather_searches FK (ON DELETE SET NULL) means deleting a user
 *    anonymises their searches — the search rows are kept but user_id
 *    becomes NULL.  Historical search data is preserved.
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

/* AND client_id = ? is the ownership verification */
$stmt = $conn->prepare('DELETE FROM users WHERE id = ? AND client_id = ?');
$stmt->bind_param('is', $id, $cid);
$stmt->execute();

if ($stmt->affected_rows === 0) {
    http_response_code(404);
    echo json_encode([
        'success' => false,
        'error'   => "Profile {$id} not found or does not belong to this session.",
    ]);
    exit;
}

echo json_encode(['success' => true, 'deleted' => $id]);

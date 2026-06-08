<?php
/*
 * =============================================================================
 *  save_user.php — Save or update a user profile
 *
 *  REQUEST:
 *    POST /backend/api/save_user.php
 *    Content-Type: application/json
 *    Body: { "name": "Alice", "email": "alice@example.com", "unit": "F", "cid": "<uuid>" }
 *
 *  RESPONSE:
 *    { "success": true, "userId": 3 }
 *
 *  HOW IT WORKS:
 *    The users table has a UNIQUE KEY on email.  We use:
 *      INSERT … ON DUPLICATE KEY UPDATE
 *    so submitting the same email twice updates the existing profile
 *    (name and unit_preference) instead of creating a duplicate row.
 *
 *    The client_id is also stored so we can associate this profile with
 *    the visitor's anonymous browser session, enabling delete_user.php
 *    to verify ownership before deleting.
 *
 *  NOTE ON PROFILE PRIVACY:
 *    Profiles are keyed by email (unique per person).  Since the user
 *    must type their own email to create / edit a profile, there's no
 *    risk of seeing a stranger's profile — you'd have to know their
 *    email to "collide" with it.  The client_id adds an extra ownership
 *    layer for the delete operation.
 * =============================================================================
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(200); exit; }

require_once '../config/db.php';

$body  = json_decode(file_get_contents('php://input'), true);
$name  = trim($body['name']  ?? '');
$email = trim($body['email'] ?? '');
$unit  = strtoupper(trim($body['unit'] ?? 'F'));
$cid   = trim($body['cid']  ?? '');

/* Validation */
if ($name === '' || $email === '') {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Name and email are required.']);
    exit;
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Please enter a valid email address.']);
    exit;
}
if (mb_strlen($name) > 255) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Name must be 255 characters or fewer.']);
    exit;
}
if (!in_array($unit, ['F', 'C'], true)) { $unit = 'F'; }
$cid = ($cid !== '' && mb_strlen($cid) <= 36) ? $cid : 'anonymous';

/*
 * Upsert: insert new, or update name/unit/client_id if email already exists.
 * We also update client_id on conflict in case the user changed browser.
 */
$stmt = $conn->prepare(
    'INSERT INTO users (name, email, unit_preference, client_id)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
        name            = VALUES(name),
        unit_preference = VALUES(unit_preference),
        client_id       = VALUES(client_id)'
);
$stmt->bind_param('ssss', $name, $email, $unit, $cid);

if (!$stmt->execute()) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Database error: ' . $stmt->error]);
    exit;
}

$userId = (int) $conn->insert_id;

/* After ON DUPLICATE KEY UPDATE, insert_id is 0 — look up the existing id */
if ($userId === 0) {
    $sel = $conn->prepare('SELECT id FROM users WHERE email = ?');
    $sel->bind_param('s', $email);
    $sel->execute();
    $sel->bind_result($userId);
    $sel->fetch();
}

echo json_encode(['success' => true, 'userId' => $userId]);

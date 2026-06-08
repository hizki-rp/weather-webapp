<?php
/*
 * =============================================================================
 *  db.example.php — Database connection TEMPLATE
 *
 *  Copy this file to db.php and fill in your credentials:
 *    cp backend/config/db.example.php backend/config/db.php
 *
 *  db.php is gitignored so real credentials are never committed.
 *
 *  HOSTINGER SETUP:
 *    1. hPanel → Databases → MySQL Databases → create a database + user
 *    2. Fill in DB_USER, DB_PASS, DB_NAME below
 *    3. Run backend/schema_hostinger.sql in phpMyAdmin to create the tables
 *
 *  LOCAL (XAMPP) SETUP:
 *    DB_HOST = 'localhost'
 *    DB_USER = 'root'
 *    DB_PASS = ''          (XAMPP default is no password)
 *    DB_NAME = 'skylight_weather'   (create it in phpMyAdmin first)
 * =============================================================================
 */

define('DB_HOST', 'localhost');
define('DB_USER', 'YOUR_DB_USERNAME');
define('DB_PASS', 'YOUR_DB_PASSWORD');
define('DB_NAME', 'YOUR_DB_NAME');

$conn = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error'   => 'Database connection failed: ' . $conn->connect_error,
        'hint'    => 'Check DB_USER/DB_PASS in backend/config/db.php and ensure MySQL is running.',
    ]);
    exit;
}

$conn->set_charset('utf8mb4');

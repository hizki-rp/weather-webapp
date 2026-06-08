-- =============================================================================
--  schema.sql — Skylight Weather App · MySQL Database Schema
--
--  HOW TO DEPLOY IN phpMyAdmin:
--    1. Open http://localhost/phpmyadmin
--    2. Click the "SQL" tab at the top
--    3. Paste this entire file and click "Go"
--    ── OR ──
--    Use the Import tab to upload this .sql file directly
--
--  What this creates:
--    • Database  skylight_weather
--    • Table     users            — optional user profiles (name, email, °F/°C pref)
--    • Table     weather_searches — every weather lookup performed in the app
-- =============================================================================


-- Create the database if it doesn't already exist, then switch to it.
-- utf8mb4 supports all Unicode characters (emoji, accented letters, etc.)
CREATE DATABASE IF NOT EXISTS skylight_weather
  CHARACTER SET utf8mb4
  COLLATE       utf8mb4_unicode_ci;

USE skylight_weather;


-- -----------------------------------------------------------------------------
--  TABLE: users
--
--  Stores optional user profile info entered via the "Save User Info" form.
--  The weather app works without a user record — it's purely opt-in.
--  If a user saves their profile, their name, email, and preferred temperature
--  unit (°F or °C) are stored here so we can remember their preference across visits.
--
--  Columns:
--    id              — auto-increment primary key
--    name            — display name the user typed in (e.g. "Alice")
--    email           — used as the unique identifier; prevents duplicate profiles
--    unit_preference — 'F' = Fahrenheit (default) | 'C' = Celsius
--    created_at      — when the profile was first created
--    updated_at      — timestamp of the most-recent update
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(255)    NOT NULL,
  email           VARCHAR(320)    NOT NULL,             -- RFC 5321 max length
  unit_preference ENUM('F', 'C') NOT NULL DEFAULT 'F',
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
                                    ON UPDATE CURRENT_TIMESTAMP,

  -- Email must be unique — prevents duplicate rows for the same person.
  -- save_user.php uses INSERT … ON DUPLICATE KEY UPDATE to upsert by email.
  UNIQUE KEY uq_users_email (email)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- -----------------------------------------------------------------------------
--  TABLE: weather_searches
--
--  One row per weather lookup performed in the app.
--  Populated automatically by weather.php every time a user searches.
--  Read by get_searches.php to populate the "RECENT SEARCHES" panel.
--  Rows are deleted individually by delete_search.php when the user clicks 🗑.
--
--  Columns:
--    id          — auto-increment primary key
--    query       — the raw text the user typed in the search box
--                  (e.g. "Paris", "90210", "40.7128,-74.0060", "Eiffel Tower")
--    city_name   — resolved city/town name returned by the geocoder
--    region      — state or administrative region (e.g. "California")
--    country     — country name (e.g. "United States")
--    latitude    — decimal latitude rounded to 4 places (precision: ~11 m)
--    longitude   — decimal longitude rounded to 4 places
--    temperature — most-recently observed temperature at this location
--    unit        — 'F' or 'C' — the unit the temperature was returned in
--    searched_at — timestamp of the most-recent search for this location
--    user_id     — FK to users.id (NULL for anonymous / guest searches)
--
--  Unique constraint on (latitude, longitude):
--    If the same location is searched again, weather.php uses
--    ON DUPLICATE KEY UPDATE to refresh the temperature and timestamp
--    instead of inserting a duplicate row.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS weather_searches (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  query       VARCHAR(255)    NOT NULL,
  city_name   VARCHAR(255)    NOT NULL DEFAULT '',
  region      VARCHAR(255)    NOT NULL DEFAULT '',
  country     VARCHAR(255)    NOT NULL DEFAULT '',
  latitude    DECIMAL(9, 4)   NOT NULL DEFAULT 0.0000,
  longitude   DECIMAL(9, 4)   NOT NULL DEFAULT 0.0000,
  temperature DECIMAL(5, 1)   NOT NULL DEFAULT 0.0,
  unit        ENUM('F', 'C') NOT NULL DEFAULT 'F',
  searched_at TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  user_id     INT UNSIGNED    NULL DEFAULT NULL,

  -- Prevent duplicate location rows; used by the ON DUPLICATE KEY UPDATE upsert.
  UNIQUE KEY uq_location (latitude, longitude),

  -- If a user profile is deleted, set their searches back to anonymous.
  CONSTRAINT fk_searches_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

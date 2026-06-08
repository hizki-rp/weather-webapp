-- =============================================================================
--  alter_tables.sql — Add client_id support to the existing Hostinger database
--
--  Run this ONCE in phpMyAdmin after the initial schema_hostinger.sql was run.
--
--  HOW TO RUN:
--    1. Log in to hPanel → Databases → phpMyAdmin
--    2. Click "u170619435_weatherdb" in the left sidebar
--    3. Click the "SQL" tab
--    4. Paste this file and click "Go"
--
--  WHAT IT DOES:
--    Before this migration every visitor shared the same search history.
--    After this migration each browser gets its own isolated view.
--
--    Changes:
--      weather_searches:
--        • Adds  client_id VARCHAR(36)  column
--        • Drops the old UNIQUE KEY (latitude, longitude) — it was global,
--          blocking two visitors from searching the same city
--        • Adds  UNIQUE KEY (client_id, latitude, longitude) — now each
--          visitor can have their own row for any city
--        • Adds an index on client_id alone for fast WHERE client_id = ?
--
--      users:
--        • Adds  client_id VARCHAR(36)  column
--        • Adds an index on client_id for fast lookups
--
--  SAFE TO RE-RUN?
--    No. Run it once. If you need to re-run, manually DROP the columns/indexes
--    first, then run this script again.
-- =============================================================================

USE u170619435_weatherdb;


-- ─────────────────────────────────────────────────────────────────────────────
--  weather_searches — add client_id, replace the global unique key
-- ─────────────────────────────────────────────────────────────────────────────

-- Step 1: Add the client_id column (default '' covers existing rows)
ALTER TABLE weather_searches
  ADD COLUMN client_id VARCHAR(36) NOT NULL DEFAULT '' AFTER user_id;

-- Step 2: Drop the old unique key that blocked multiple users per location
ALTER TABLE weather_searches
  DROP INDEX uq_location;

-- Step 3: New unique key — per-visitor per-location deduplication
--   This means:
--     Same visitor + same city → ON DUPLICATE KEY UPDATE (refresh temp/time)
--     Different visitor + same city → separate row (no conflict)
ALTER TABLE weather_searches
  ADD UNIQUE KEY uq_client_location (client_id, latitude, longitude);

-- Step 4: Plain index on client_id alone — speeds up WHERE client_id = ?
--   in get_searches.php and delete_search.php
CREATE INDEX idx_searches_cid ON weather_searches (client_id);


-- ─────────────────────────────────────────────────────────────────────────────
--  users — add client_id
-- ─────────────────────────────────────────────────────────────────────────────

-- The client_id here lets delete_user.php verify ownership:
--   DELETE FROM users WHERE id = ? AND client_id = ?
ALTER TABLE users
  ADD COLUMN client_id VARCHAR(36) NOT NULL DEFAULT '' AFTER unit_preference;

CREATE INDEX idx_users_cid ON users (client_id);


-- ─────────────────────────────────────────────────────────────────────────────
--  historical_searches — create new table (assessment 2.1 CREATE feature)
--
--  This table is new — it was not in the original schema.
--  Each row records one date-range historical weather search by a visitor.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS historical_searches (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  client_id   VARCHAR(36)     NOT NULL DEFAULT '',
  query       VARCHAR(255)    NOT NULL,
  city_name   VARCHAR(255)    NOT NULL DEFAULT '',
  region      VARCHAR(255)    NOT NULL DEFAULT '',
  country     VARCHAR(255)    NOT NULL DEFAULT '',
  latitude    DECIMAL(9, 4)   NOT NULL DEFAULT 0.0000,
  longitude   DECIMAL(9, 4)   NOT NULL DEFAULT 0.0000,
  start_date  DATE            NOT NULL,
  end_date    DATE            NOT NULL,
  unit        ENUM('F', 'C') NOT NULL DEFAULT 'F',
  searched_at TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_hist_cid (client_id),
  INDEX idx_hist_dates (start_date, end_date)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

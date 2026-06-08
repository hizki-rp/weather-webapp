-- =============================================================================
--  schema_hostinger.sql — Skylight Weather App · Hostinger MySQL Schema
--
--  Database credentials (set in backend/config/db.php):
--    Name:     u170619435_weatherdb
--    Username: u170619435_weatherdb
--    Password: Rootpass@123
--
--  HOW TO RUN (fresh install):
--    1. Log in to hPanel → Databases → phpMyAdmin
--    2. Click "u170619435_weatherdb" in the left sidebar
--    3. Click the "SQL" tab
--    4. Paste and click "Go"
--
--  IF YOU ALREADY RAN THE OLD SCHEMA:
--    Run alter_tables.sql instead — it adds only the new columns.
-- =============================================================================

USE u170619435_weatherdb;


-- ─────────────────────────────────────────────────────────────────────────────
--  TABLE: users
--
--  Optional profiles saved via the (👤) profile button in the app header.
--  Profiles are identified by email (unique) and linked to a browser session
--  via client_id so delete_user.php can verify ownership.
--
--  Columns:
--    id              — auto-increment PK
--    name            — display name ("Alice")
--    email           — unique identifier; prevents duplicate profiles
--    unit_preference — 'F' Fahrenheit | 'C' Celsius (default 'F')
--    client_id       — browser UUID from localStorage; used for ownership checks
--    created_at / updated_at — audit timestamps
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id              INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(255)    NOT NULL,
  email           VARCHAR(320)    NOT NULL,
  unit_preference ENUM('F', 'C') NOT NULL DEFAULT 'F',
  client_id       VARCHAR(36)     NOT NULL DEFAULT '',
  created_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
                                    ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_users_email (email),
  INDEX idx_users_cid (client_id)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
--  TABLE: weather_searches
--
--  One row per (visitor, location) pair.  Auto-populated by weather.php.
--  Read by get_searches.php; deleted by delete_search.php.
--
--  Visitor isolation:
--    client_id stores the browser UUID.  All queries are filtered by it
--    so each visitor sees only their own history.
--
--  UNIQUE KEY uq_client_location (client_id, latitude, longitude):
--    Same visitor + same city → ON DUPLICATE KEY UPDATE (refresh timestamp)
--    Different visitor + same city → separate rows (no conflict)
--
--  Columns:
--    id          — auto-increment PK
--    client_id   — browser UUID (from localStorage, sent as ?cid= param)
--    query       — raw text the user typed ("Paris", "90210", "40.71,-74.00")
--    city_name   — resolved city/town from Nominatim geocoder
--    region      — state / region name
--    country     — country name
--    latitude    — decimal lat rounded to 4 places (~11 m precision)
--    longitude   — decimal lon rounded to 4 places
--    temperature — most-recently observed temperature
--    unit        — 'F' or 'C'
--    searched_at — auto-updates to NOW() on every re-search of the same place
--    user_id     — optional FK to users.id (NULL = anonymous)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS weather_searches (
  id          INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  client_id   VARCHAR(36)     NOT NULL DEFAULT '',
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

  -- Per-visitor deduplication: same visitor + same place = update, not insert
  UNIQUE KEY uq_client_location (client_id, latitude, longitude),

  -- Index for fast WHERE client_id = ? queries
  INDEX idx_searches_cid (client_id),

  CONSTRAINT fk_searches_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE SET NULL
    ON UPDATE CASCADE

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ─────────────────────────────────────────────────────────────────────────────
--  TABLE: historical_searches
--
--  One row per date-range query submitted via HistoricalSearch.tsx.
--  Satisfies assessment 2.1 CREATE: "Store all this information into a database."
--
--  Unlike weather_searches, each historical query is always a new INSERT —
--  the same location + date range can reasonably be searched multiple times.
--
--  Columns:
--    id          — auto-increment PK
--    client_id   — visitor UUID; scopes queries per browser
--    query       — raw location text the user typed
--    city_name   — resolved city from Nominatim
--    region      — state / region
--    country     — country
--    latitude    — geocoded lat (4 decimal places)
--    longitude   — geocoded lon (4 decimal places)
--    start_date  — range start (YYYY-MM-DD)
--    end_date    — range end (YYYY-MM-DD)
--    unit        — 'F' or 'C' at time of search
--    searched_at — auto-set to NOW() on INSERT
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

  -- Index for fast WHERE client_id = ? queries
  INDEX idx_hist_cid (client_id),

  -- Index for date-range filtering if needed later
  INDEX idx_hist_dates (start_date, end_date)

) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

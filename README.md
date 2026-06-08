# Weather App

Built by **Hizkiyas Gebregiorgis** · PM Accelerator AI Engineer Intern Assessment

A full-stack weather app: React + TypeScript frontend, PHP backend, MySQL database, deployed on Hostinger.

Test the project here: https://deepskyblue-wolf-400252.hostingersite.com/
---

## Table of Contents

1. [What the app does](#what-the-app-does)
2. [Tech stack at a glance](#tech-stack-at-a-glance)
3. [How the pieces connect — full data flow](#how-the-pieces-connect)
4. [Project file map](#project-file-map)
5. [How user identity works (no login)](#how-user-identity-works-no-login)
6. [Database schema explained](#database-schema-explained)
7. [API endpoint reference](#api-endpoint-reference)
8. [Frontend architecture](#frontend-architecture)
9. [Deploying to Hostinger](#deploying-to-hostinger)
10. [Fixing 404 errors](#fixing-404-errors)
11. [How to extend or modify the code](#how-to-extend-or-modify-the-code)
12. [Configuration reference](#configuration-reference)

---

## What the app does

- User types any location (city, ZIP code, GPS coordinates, landmark)
- App geocodes it via **Nominatim** (OpenStreetMap, free, no key)
- Fetches current weather + 5-day forecast from **Open-Meteo** (free, no key)
- Saves the search to **MySQL** so the user sees their recent searches next visit
- User can optionally save a profile (name, email, °F/°C preference)
- All data is isolated per browser using an anonymous **client ID** (see §5)

---

## Tech stack at a glance

| Layer | Technology | Why |
|---|---|---|
| UI | React 19 + TypeScript | Component reuse, type safety |
| Build | Vite 8 | Fast dev server, optimised prod bundles |
| Styling | Vanilla CSS (App.css) | No framework dependency |
| Backend | PHP 8 (MySQLi) | Runs natively on Hostinger shared hosting |
| Database | MySQL 8 via phpMyAdmin | Hostinger  |
| Geocoding | Nominatim (OpenStreetMap) | Handles cities, ZIPs, landmarks, GPS |
| Weather | Open-Meteo API | Free, no API key, global coverage |
| Hosting | Hostinger shared hosting | `public_html/` = web root |

---

## How the pieces connect

```
Browser (React app)
│
│  1. User types location + clicks Search
│
├──► useWeather hook (src/hooks/useWeather.ts)
│       • holds: query, weatherData, loading, error, unit
│       • calls: search(q, unit) with ?cid=<clientId>
│
│  2. HTTP GET → Hostinger
│
├──► backend/api/weather.php
│       │
│       ├──► Nominatim API (geocoding)   "Paris" → lat:48.85, lon:2.35
│       ├──► Open-Meteo API (weather)    lat/lon → temperature, forecast, etc.
│       └──► MySQL INSERT … ON DUPLICATE KEY UPDATE
│               table: weather_searches
│               scoped to: client_id (the visitor's browser UUID)
│
│  3. JSON response → React
│
├──► weatherData state updates → WeatherPanel, ConditionsPanel, ForecastStrip re-render
│
│  4. Parallel: refresh recent searches
│
└──► useRecentSearches hook (src/hooks/useRecentSearches.ts)
        • calls: GET /api/get_searches.php?cid=<clientId>
        • MySQL: SELECT … WHERE client_id = ? ORDER BY searched_at DESC LIMIT 10
        • updates: recentSearches state → RecentSearches component re-renders
```

**Profile flow (👤 button):**
```
User clicks 👤 → SaveUserInfo modal opens
  → reads localStorage 'skylight_user' → pre-fills form if found
  → POST /api/save_user.php  { name, email, unit, cid }
  → MySQL INSERT … ON DUPLICATE KEY UPDATE (keyed by email)
  → localStorage.setItem('skylight_user', { id, name, email, unit })
  → App.tsx sets hasProfile=true → header button gets active highlight
```

---

## Project file map

```
reactphpcrud/
│
├── README.md                        ← you are here
│
├── frontend/                        ← React + TypeScript app (Vite)
│   ├── index.html                   ← SPA entry point; loads /assets/index-*.js
│   ├── vite.config.ts               ← Vite build config (plugins: react)
│   ├── tsconfig.app.json            ← TypeScript config (strict, bundler mode)
│   └── src/
│       ├── main.tsx                 ← mounts <App /> into #root
│       ├── App.tsx                  ← ROOT: wires hooks → components; ~80 lines
│       ├── App.css                  ← ALL styles (20 numbered sections)
│       │
│       ├── types/
│       │   └── weather.ts           ← shared TS interfaces (WeatherData, etc.)
│       │
│       ├── constants/
│       │   └── config.ts            ← API_BASE URL (change this for deployment)
│       │
│       ├── utils/
│       │   ├── clientId.ts          ← generates/reads the anonymous visitor UUID
│       │   ├── formatters.ts        ← formatDatetime(), getForecastLabels()
│       │   └── weatherIcons.tsx     ← maps WMO codes → react-icons/wi components
│       │
│       ├── hooks/
│       │   ├── useWeather.ts        ← all weather-fetch state + search/GPS/unit logic
│       │   └── useRecentSearches.ts ← recent-searches state + load/remove/clearAll
│       │
│       └── components/
│           ├── Header.tsx           ← brand, unit toggle, 👤 profile button
│           ├── SearchBar.tsx        ← location input + My Location + Search
│           ├── WelcomeState.tsx     ← empty state / loading placeholder
│           ├── RecentSearches.tsx   ← MySQL history panel + CSV/JSON export
│           ├── HistoricalSearch.tsx ← date-range historical weather search
│           ├── Footer.tsx           ← attribution bar + PM Accelerator description
│           ├── SaveUserInfo.tsx     ← profile form: create / update / delete
│           │
│           ├── ui/                  ← reusable primitives (used across the app)
│           │   ├── Button.tsx       ← extends <button> with loading + leftIcon
│           │   ├── Spinner.tsx      ← sm (inline) or lg (full-page) ring
│           │   ├── ErrorBanner.tsx  ← dismissible red alert
│           │   ├── Modal.tsx        ← backdrop + centred card
│           │   └── index.ts         ← barrel: import { Button, Modal } from './ui'
│           │
│           └── weather/             ← weather-specific display components
│               ├── WeatherIcon.tsx  ← single emoji or layered moon+cloud
│               ├── WeatherPanel.tsx ← left card (city, temp, icon)
│               ├── ConditionsPanel.tsx ← right card (humidity, wind, etc.)
│               ├── ForecastCard.tsx ← one day in the forecast strip
│               ├── ForecastStrip.tsx ← 5-day row (uses ForecastCard)
│               └── index.ts         ← barrel export
│
└── backend/                         ← PHP files (deploy to public_html/backend/)
    │
    ├── config/
    │   └── db.php                   ← MySQL connection (edit credentials here)
    │
    ├── api/
    │   ├── .htaccess                ← CORS headers at Apache level (covers all endpoints)
    │   ├── helpers.php              ← shared utilities: fetchJson, getWeatherCondition, etc.
    │   ├── weather.php              ← geocode + fetch weather + save to DB
    │   ├── historical_weather.php   ← date-range weather from Open-Meteo Archive API
    │   ├── get_searches.php         ← return this visitor's recent searches
    │   ├── delete_search.php        ← delete one search (ownership-verified)
    │   ├── save_user.php            ← create or update user profile
    │   └── delete_user.php          ← delete user profile (ownership-verified)
    │
    ├── schema_hostinger.sql         ← fresh-install schema (run once in phpMyAdmin)
    └── alter_tables.sql             ← migration if you already ran the old schema
```

---

## How user identity works (no login)

### The problem
Multiple visitors share one MySQL database. Without any identity mechanism, everyone would see everyone else's recent searches.

### The solution: anonymous client ID
On the very first page load, the browser runs this (in `src/utils/clientId.ts`):

```ts
const id = crypto.randomUUID()       // "f47ac10b-58cc-4372-a567-0e02b2c3d479"
localStorage.setItem('skylight_client_id', id)
```

This UUID is sent with **every API request** as `?cid=` or in the POST body.

The PHP backend:
- **Saves** every search row with `client_id = <uuid>`
- **Filters** all SELECT queries with `WHERE client_id = ?`
- **Verifies** ownership before any DELETE with `AND client_id = ?`

### Isolation guarantee

| Scenario | Result |
|---|---|
| Visitor A searches "Paris" | Stored with A's UUID |
| Visitor B searches "Paris" | Stored with B's UUID — separate row |
| Visitor A loads recent searches | Sees only their own rows |
| Visitor B tries to delete A's row | `affected_rows = 0` — silently blocked |

### Known limitations
- Clearing `localStorage` loses your search history (a new UUID is generated)
- Different browsers/devices = different histories
- Not tamper-proof (someone could send a fake UUID) — acceptable because there's no sensitive data

### User profiles
Profiles (name, email, unit preference) are identified by **email** (unique in the database). Two visitors won't accidentally share a profile unless they type the same email. The `client_id` is stored alongside the profile to verify ownership for the delete operation.

---

## Database schema explained

### `users` table
```
id              INT    — primary key
name            TEXT   — "Alice"
email           TEXT   — unique; acts as the profile's login identifier
unit_preference ENUM   — 'F' or 'C'
client_id       TEXT   — browser UUID; used to verify delete ownership
created_at      TS     — first saved
updated_at      TS     — last edited (auto-updates)
```

### `weather_searches` table
```
id          INT    — primary key
client_id   TEXT   — visitor UUID; all queries filter by this
query       TEXT   — raw input ("Paris", "90210", "40.71,-74.00")
city_name   TEXT   — resolved name from Nominatim ("Paris")
region      TEXT   — state/region ("Île-de-France")
country     TEXT   — country ("France")
latitude    DEC    — rounded to 4 places for deduplication
longitude   DEC    — rounded to 4 places
temperature DEC    — most recent temperature at this location
unit        ENUM   — 'F' or 'C'
searched_at TS     — auto-refreshed by ON DUPLICATE KEY UPDATE
user_id     INT    — FK → users.id (NULL for anonymous searches)

UNIQUE KEY (client_id, latitude, longitude)
  → same visitor + same city = UPDATE; different visitor + same city = INSERT
```

### How `ON DUPLICATE KEY UPDATE` is used
When the same visitor searches the same location twice, the UNIQUE KEY fires and the row is updated (temperature refreshed, timestamp updated) instead of a new row being inserted. This keeps the list clean — one entry per location per visitor.

---

## API endpoint reference

Base URL: `https://deepskyblue-wolf-400252.hostingersite.com/backend/api`

All endpoints accept and return JSON. All require the `cid` parameter.

### `GET /weather.php`
Geocode + fetch weather + save to DB.

| Parameter | Type | Required | Description |
|---|---|---|---|
| `q` | string | yes | Location text (any format) |
| `unit` | `F` \| `C` | no | Temperature unit (default `F`) |
| `cid` | string | yes | Visitor UUID from localStorage |

**Success response:**
```json
{
  "success": true,
  "location": { "city": "Paris", "region": "...", "country": "France", "lat": 48.85, "lon": 2.35 },
  "current":  { "temp": 72, "feelsLike": 70, "condition": "Partly cloudy", "icon": "⛅", ... },
  "forecast": [ { "date": "2025-06-05", "high": 75, "low": 60, ... }, ... ],
  "unit": "F",
  "unitSymbol": "°F",
  "datetime": "2025-06-05T14:30"
}
```

### `GET /get_searches.php`
Return this visitor's 10 most-recent searches.

| Parameter | Type | Required |
|---|---|---|
| `cid` | string | yes |

### `POST /delete_search.php`
Delete one search row. Body: `{ "id": 5, "cid": "..." }`

### `POST /save_user.php`
Create or update user profile. Body: `{ "name": "Alice", "email": "...", "unit": "F", "cid": "..." }`

### `POST /delete_user.php`
Delete user profile. Body: `{ "id": 3, "cid": "..." }`

---

## Frontend architecture

### Component hierarchy
```
App.tsx                         (orchestrator — no rendering logic)
├── Header                      props: unit, onUnitToggle, onInfoClick, hasProfile
├── SearchBar                   props: query, onQueryChange, onSearch, onMyLocation, loading
├── ErrorBanner (ui)            props: message, onDismiss
├── WelcomeState                props: loading
├── div.main-grid               (only when weatherData exists)
│   ├── WeatherPanel            props: location, current, unitSymbol, datetime
│   └── ConditionsPanel         props: current
├── ForecastStrip               props: forecast, unitSymbol
├── HistoricalSearch            props: unit
├── RecentSearches              props: searches, deletingId, loading, onRefresh, onDelete, onClearAll
├── Footer
└── Modal (ui)                  props: onClose       (only when showUserForm=true)
    └── SaveUserInfo            props: defaultUnit, onSave, onClose
```

### State ownership
| State | Owned by | Purpose |
|---|---|---|
| `query` | `useWeather` | current input text |
| `weatherData` | `useWeather` | full API response |
| `loading`, `error`, `unit` | `useWeather` | fetch status + preferences |
| `searches`, `deletingId` | `useRecentSearches` | MySQL sidebar data |
| `showUserForm`, `hasProfile` | `App.tsx` | modal visibility |

### How to add a new page / route
The app currently has no client-side routing (just one view). If you want to add routes:
1. `npm install react-router-dom` (already in package.json)
2. Wrap `<App />` in `<BrowserRouter>` in `main.tsx`
3. Add `<Route>` elements in App.tsx
4. Add a `.htaccess` to `public_html/` (see Deployment section)

---

## Deploying to Hostinger

### Step 1 — Build the frontend
```bash
cd frontend
npm run build          # produces frontend/dist/
```

### Step 2 — Upload files
Using Hostinger's File Manager or FTP:

```
Hostinger public_html/
├── index.html          ← from frontend/dist/index.html
├── assets/             ← from frontend/dist/assets/   (JS + CSS bundles)
└── backend/            ← the entire backend/ folder from this repo
    ├── config/
    │   └── db.php
    └── api/
        ├── weather.php
        ├── get_searches.php
        ├── delete_search.php
        ├── save_user.php
        └── delete_user.php
```

### Step 3 — Set up the database
1. hPanel → Databases → phpMyAdmin
2. Click `u170619435_weatherdb` in the left sidebar
3. Click SQL tab → paste `backend/schema_hostinger.sql` → Go
4. If you already ran the old schema: paste `backend/alter_tables.sql` instead

### Step 4 — Verify `API_BASE`
`frontend/src/constants/config.ts`:
```ts
export const API_BASE = 'https://deepskyblue-wolf-400252.hostingersite.com/backend/api'
```
After editing this, rebuild (`npm run build`) and re-upload `dist/`.

### Step 5 — Add `.htaccess` (SPA routing)
Create `public_html/.htaccess`:
```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [QSA,L]
```
This ensures refreshing a page or direct URL access returns `index.html` instead of a 404.

---

## Fixing 404 errors

### Symptom: API calls return 404
**Cause:** The PHP files are not at the expected path on the server.

**Fix:** Confirm `weather.php` is reachable:
```
https://deepskyblue-wolf-400252.hostingersite.com/backend/api/weather.php?q=test&unit=F&cid=test
```
You should see JSON, not a 404.  
If you see 404, re-upload the `backend/` folder to `public_html/backend/`.

### Symptom: Frontend JS/CSS files return 404
**Cause:** The `assets/` folder from the Vite build wasn't uploaded.

**Fix:** Upload everything inside `frontend/dist/` to `public_html/`, including the `assets/` subfolder.

### Symptom: Page refreshes go to 404
**Cause:** Hostinger's Apache doesn't know to serve `index.html` for SPA routes.

**Fix:** Add the `.htaccess` file shown in Step 5 above.

### Symptom: CORS error in the browser console
**Cause:** The PHP files are on a different origin than the frontend (shouldn't happen on Hostinger since both are on the same domain).

**Fix:** Confirm all PHP files have:
```php
header('Access-Control-Allow-Origin: *');
```
This is already in all endpoint files. If you've moved files, re-check they include `../config/db.php` with the correct relative path.

### Symptom: `crypto.randomUUID is not a function`
**Cause:** Very old browser (pre-2021).

**Fix:** Add this polyfill at the top of `clientId.ts`:
```ts
const uuid = typeof crypto.randomUUID === 'function'
  ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = Math.random() * 16 | 0
      return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16)
    })
```

---

## How to extend or modify the code

### Change the API base URL
Edit one line:
```
frontend/src/constants/config.ts  →  export const API_BASE = '...'
```
Then `npm run build` and re-upload `dist/`.

### Add a new weather metric (e.g. visibility)
1. `backend/api/weather.php` — add `visibility` to the `&current=` parameter in the Open-Meteo URL, then include it in the `current` block of the JSON response
2. `frontend/src/types/weather.ts` — add `visibility: number` to `CurrentConditions`
3. `frontend/src/components/weather/ConditionsPanel.tsx` — add a `<MetricTile>` row

### Add a new API endpoint
1. Create `backend/api/my_endpoint.php` with the same CORS headers and `require_once '../config/db.php'`
2. Call it from a new hook or an existing one using `fetch(\`${API_BASE}/my_endpoint.php\`)`

### Add a new reusable UI component
1. Create `frontend/src/components/ui/MyComponent.tsx`
2. Export it in `frontend/src/components/ui/index.ts`
3. Import with `import { MyComponent } from '../ui'`

### Change the database credentials
Edit `backend/config/db.php` — only file that contains credentials:
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'u170619435_weatherdb');
define('DB_PASS', 'Rootpass@123');
define('DB_NAME', 'u170619435_weatherdb');
```

### Run locally (XAMPP)
1. Change `API_BASE` in `constants/config.ts` to `http://localhost/reactphpcrud/backend/api`
2. Update `db.php` credentials to `root` / `""` (XAMPP defaults)
3. Run `schema_hostinger.sql` in your local phpMyAdmin (will need to rename to `skylight_weather`)
4. `cd frontend && npm run dev`

---

## Configuration reference

| File | What to edit | When |
|---|---|---|
| `frontend/src/constants/config.ts` | `API_BASE` URL | Changing hosting domain |
| `backend/config/db.php` | DB credentials | Moving to a different host |
| `backend/schema_hostinger.sql` | Table definitions | Schema changes |
| `backend/alter_tables.sql` | Migrations | Updating existing DB |
| `frontend/tsconfig.app.json` | TypeScript rules | Changing TS strictness |
| `frontend/vite.config.ts` | Build options, proxy | Dev server config |

---

## Changelog — v2 (Assessment completion pass)

This section documents every deliberate change made during the second development pass to fully satisfy the PM Accelerator AI Engineer Intern Assessment requirements.

---

### New features added

#### Historical date-range weather (assessment §2.1 CREATE)
**What was missing:** The assessment required users to enter a location _and a date range_ and see temperatures for that range, stored in the database.

**What was added:**
- `frontend/src/components/HistoricalSearch.tsx` — new section with a location input, two date pickers (From / To), and a results table showing Date · Condition · High · Low · Precip for each day.  Client-side validation runs before the server is hit (fast user feedback).
- `backend/api/historical_weather.php` — new PHP endpoint that geocodes the location, calls the Open-Meteo _Archive_ API (free, data back to 1940), saves the query to `historical_searches`, and returns the daily rows.
- `backend/api/helpers.php` — new shared helpers file (`fetchJson`, `getWeatherCondition`, `degreesToCardinal`, `formatTime`) extracted from `weather.php` so both endpoints stay DRY.
- `historical_searches` table — added to `schema_hostinger.sql` (fresh install) and `alter_tables.sql` (existing DB migration).

**Date-range rules enforced on both client and server:**
- start ≤ end
- end ≥ 5 days ago (Open-Meteo archive lag)
- start ≥ 1940-01-01
- range ≤ 90 days

---

#### Explicit UPDATE demonstration (assessment §2.2 UPDATE)
**What was missing:** The ↻ refresh button existed but was not clearly labelled as the database UPDATE operation.

**What was added:**
- The ↻ button in `RecentSearches.tsx` now has `title="Update weather data (re-fetches and saves to database)"`.
- A code comment explains that clicking it causes `weather.php` to run `INSERT … ON DUPLICATE KEY UPDATE temperature = …, searched_at = NOW()` — the explicit database-level UPDATE.

---

#### CSV and JSON export (assessment §2.3 Data Export)
**What was missing:** No way to download search history.

**What was added:**
- `exportCSV(searches)` and `exportJSON(searches)` functions in `RecentSearches.tsx`.
- "↓ CSV" and "↓ JSON" buttons in the recent-searches header row.
- Both functions use the browser's `Blob` + `URL.createObjectURL` API — no extra server round-trip.
- Data source is the MySQL `weather_searches` table (loaded via `get_searches.php`), satisfying "export data from the database."

---

#### Weather icons from a library (react-icons/wi)
**What changed:** Weather conditions were displayed as plain emojis (⛅, 🌧, etc.).

**What was replaced:**
- `frontend/src/utils/weatherIcons.tsx` — new utility that maps WMO weather codes (0–99) to `react-icons/wi` components (`WiDaySunny`, `WiNightClear`, `WiDayCloudy`, `WiCloudy`, `WiFog`, `WiSprinkle`, `WiSleet`, `WiRain`, `WiSnow`, `WiShowers`, `WiThunderstorm`).
- `backend/api/weather.php` — now returns `wmoCode` (integer) instead of `icon` (emoji string); icons are rendered entirely on the frontend.
- `frontend/src/types/weather.ts` — `CurrentConditions` and `ForecastDay` now use `wmoCode: number` (was `icon: string`).
- `WeatherIcon.tsx`, `ForecastCard.tsx`, `ConditionsPanel.tsx` — updated to call `getWeatherIcon(wmoCode, isDay, { size })`.

---

#### PM Accelerator description (assessment requirement)
**What was missing:** Builder name and PM Accelerator description were absent.

**What was added (Footer.tsx):**
```
Built by Hizkiyas Gebregiorgis · PM Accelerator — the world's most advanced
Product Manager training program, helping PMs grow through real-world projects
and mentorship. · AI Engineer Intern Assessment
```
Includes a hyperlink to the PM Accelerator LinkedIn page.

---

#### CORS fix for all endpoints
**Problem:** `DELETE` from `delete_user.php` and `OPTIONS` preflights to any endpoint were blocked by CORS policy because Apache answered the `OPTIONS` request before PHP ran.

**Fix:** `backend/api/.htaccess` — sets `Access-Control-Allow-Origin: *` at the Apache level and returns 200 for all OPTIONS requests via a `RewriteRule`. This covers every current and future `.php` file in the `api/` directory without touching each file individually.

---

### What stayed the same

| Area | Status |
|---|---|
| Current weather search (location input → results) | Unchanged |
| 5-day forecast strip | Unchanged |
| Anonymous client-ID isolation (`?cid=`) | Unchanged |
| Recent searches sidebar (READ + DELETE) | Logic unchanged; export buttons added |
| User profile modal (CREATE / UPDATE / DELETE) | Unchanged |
| `useWeather` / `useRecentSearches` hooks | Unchanged |
| `Button`, `Spinner`, `ErrorBanner`, `Modal` UI primitives | Unchanged |
| `backend/config/db.php` credentials | Unchanged |
| Hostinger deployment process | Unchanged (add new files + run alter_tables.sql) |
| React 19 + TypeScript + Vite + vanilla CSS stack | Unchanged |

---

### Deployment steps for v2 (upgrading an existing Hostinger install)

1. Upload new/changed backend files:
   - `backend/api/helpers.php` ← **new**
   - `backend/api/historical_weather.php` ← **new**
   - `backend/api/.htaccess` ← **new** (CORS fix)
   - `backend/api/weather.php` ← updated (uses helpers.php, returns wmoCode)

2. Run `backend/alter_tables.sql` in phpMyAdmin to create the `historical_searches` table.

3. Rebuild and re-upload the frontend:
   ```bash
   cd frontend
   npm run build
   # upload frontend/dist/* to public_html/
   ```

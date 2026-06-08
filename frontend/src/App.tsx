/*
 * App.tsx — Root component and application orchestrator.
 *
 * This file's only job is to:
 *   1. Pull in the two custom hooks (weather data + recent searches)
 *   2. Wire their outputs to the right components as props
 *   3. Coordinate cross-cutting actions (search → refresh recent searches)
 *
 * There is no rendering logic here — every visible element lives in its own
 * component file.  New features should be added to the appropriate component
 * or hook, not here.
 *
 * Component tree:
 *   App
 *   ├── Header              — brand, unit toggle, (👤) button
 *   ├── SearchBar           — text input, My location, Search button
 *   ├── ErrorBanner         — dismissible error alert (conditional)
 *   ├── WelcomeState        — empty state / loading placeholder (conditional)
 *   ├── main-grid           — shown once weather data is available
 *   │   ├── WeatherPanel    — left card: city, temperature, icon
 *   │   └── ConditionsPanel — right card: humidity, wind, pressure, etc.
 *   ├── ForecastStrip       — 5-day forecast (conditional)
 *   ├── MapPanel            — Google Maps embed for the location (conditional)
 *   ├── GiphyPanel          — Weather-themed GIF from Giphy (conditional)
 *   ├── YoutubePanel        — Weather videos for the location (conditional)
 *   ├── HistoricalSearch    — date-range historical weather (always shown)
 *   ├── RecentSearches      — MySQL-backed history panel (conditional)
 *   ├── Footer              — attribution bar
 *   └── Modal > SaveUserInfo — user-profile form overlay (conditional)
 */

import { useEffect, useState, useCallback } from 'react'
import './App.css'

/* ── Hooks ──────────────────────────────────────────────────────────── */
import { useWeather }         from './hooks/useWeather'
import { useRecentSearches }  from './hooks/useRecentSearches'

/* ── UI primitives ──────────────────────────────────────────────────── */
import { ErrorBanner, Modal } from './components/ui'

/* ── Layout / section components ───────────────────────────────────── */
import Header           from './components/Header'
import SearchBar        from './components/SearchBar'
import WelcomeState     from './components/WelcomeState'
import RecentSearches   from './components/RecentSearches'
import HistoricalSearch from './components/HistoricalSearch'
import Footer           from './components/Footer'

/* ── Weather-specific components ────────────────────────────────────── */
import { WeatherPanel, ConditionsPanel, ForecastStrip } from './components/weather'

/* ── Assessment 2.2 — extra API integrations ────────────────────────── */
import MapPanel     from './components/MapPanel'
import GiphyPanel   from './components/GiphyPanel'
import YoutubePanel from './components/YoutubePanel'

/* ── Standalone modal content ───────────────────────────────────────── */
import SaveUserInfo from './components/SaveUserInfo.tsx'

import type { Unit } from './types/weather'


export default function App() {

  /* ── Modal + profile state ───────────────────────────────────────── */
  const [showUserForm, setShowUserForm] = useState(false)

  /*
   * hasProfile — true when a profile is stored in localStorage.
   * Re-checked every time the modal closes so the header button updates
   * immediately after a save or delete.
   */
  const [hasProfile, setHasProfile] = useState(
    () => !!localStorage.getItem('skylight_user')
  )


  /* ── Weather hook — owns all weather-fetching state ──────────────── */
  const {
    query,        setQuery,
    weatherData,
    loading,
    error,        setError,
    unit,
    search,
    handleMyLocation,
    handleUnitToggle,
  } = useWeather()


  /* ── Recent searches hook — owns MySQL search history state ─────── */
  const {
    searches:  recentSearches,
    deletingId,
    load:      loadSearches,
    remove:    deleteSearch,
    clearAll,
  } = useRecentSearches()


  /* ── Bootstrap: load recent searches once when the app mounts ───── */
  useEffect(() => {
    loadSearches()
  }, [loadSearches])


  /* ── Coordinated actions ─────────────────────────────────────────── */

  /*
   * doSearch — run a weather search then refresh the recent-searches list.
   * Any component that triggers a search should call this wrapper, not
   * search() directly, so the sidebar always stays up-to-date.
   */
  const doSearch = useCallback(async (q?: string, u?: Unit) => {
    const ok = await search(q ?? query, u ?? unit)
    if (ok) loadSearches()
  }, [search, query, unit, loadSearches])

  /*
   * doUnitToggle — switch °F/°C, re-fetch the last location, then refresh
   * recent searches (the stored temperature will now be in the new unit).
   */
  const doUnitToggle = useCallback(async (newUnit: Unit) => {
    const ok = await handleUnitToggle(newUnit)
    if (ok) loadSearches()
  }, [handleUnitToggle, loadSearches])

  /*
   * doMyLocation — get GPS coordinates from the browser, search, then
   * refresh recent searches.
   */
  const doMyLocation = useCallback(async () => {
    const ok = await handleMyLocation()
    if (ok) loadSearches()
  }, [handleMyLocation, loadSearches])


  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <div className="app-wrapper">

      <Header
        unit={unit}
        onUnitToggle={doUnitToggle}
        onInfoClick={() => setShowUserForm(true)}
        hasProfile={hasProfile}
      />

      <SearchBar
        query={query}
        onQueryChange={setQuery}
        onSearch={() => doSearch()}
        onMyLocation={doMyLocation}
        loading={loading}
      />

      {/* Error banner — only rendered when error is non-empty */}
      {error && (
        <ErrorBanner message={error} onDismiss={() => setError('')} />
      )}

      {/* Welcome / loading placeholder — shown when there's no weather result */}
      {!weatherData && (
        <WelcomeState loading={loading} />
      )}

      {/* Main weather content — shown once a search succeeds */}
      {weatherData && (
        <>
          <div className="main-grid">
            <WeatherPanel
              location={weatherData.location}
              current={weatherData.current}
              unitSymbol={weatherData.unitSymbol}
              datetime={weatherData.datetime}
            />
            <ConditionsPanel
              current={weatherData.current}
            />
          </div>

          <ForecastStrip
            forecast={weatherData.forecast}
            unitSymbol={weatherData.unitSymbol}
          />

          {/* ── Assessment 2.2 — extra API integrations ───────────── */}

          {/* Google Maps — shows an interactive map of the searched location */}
          <MapPanel
            lat={weatherData.location.lat}
            lon={weatherData.location.lon}
            cityName={weatherData.location.city}
          />

          {/* Giphy — a weather-themed GIF matching the current condition */}
          <GiphyPanel wmoCode={weatherData.current.wmoCode} />

          {/* YouTube — weather news/forecast videos for the current city */}
          <YoutubePanel
            location={weatherData.location.city}
            condition={weatherData.current.condition}
          />
        </>
      )}

      {/* Historical weather — date-range search (assessment 2.1 CREATE + date validation) */}
      <HistoricalSearch unit={unit} />

      {/* Recent searches — shown whenever there are saved rows in MySQL */}
      {recentSearches.length > 0 && (
        <RecentSearches
          searches={recentSearches}
          deletingId={deletingId}
          loading={loading}
          onRefresh={(q) => doSearch(q, unit)}
          onUpdate={(q, u) => doSearch(q, u)}
          onDelete={deleteSearch}
          onClearAll={clearAll}
        />
      )}

      <Footer />

      {/* User profile modal — rendered on top of everything else */}
      {showUserForm && (
        <Modal onClose={() => {
          /* Re-read localStorage so the header button reflects any save/delete */
          setHasProfile(!!localStorage.getItem('skylight_user'))
          setShowUserForm(false)
        }}>
          <SaveUserInfo
            defaultUnit={unit}
            onSave={(savedUnit: string) => {
              setHasProfile(true)
              if (savedUnit !== unit) doUnitToggle(savedUnit as Unit)
              setShowUserForm(false)
            }}
            onClose={() => {
              setHasProfile(!!localStorage.getItem('skylight_user'))
              setShowUserForm(false)
            }}
          />
        </Modal>
      )}

    </div>
  )
}

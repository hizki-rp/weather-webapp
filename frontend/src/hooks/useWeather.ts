/*
 * hooks/useWeather.ts — All weather-fetching state and logic.
 *
 * ── Responsibility ──────────────────────────────────────────────────────────
 *  This hook is the single owner of everything related to fetching and
 *  displaying weather data.  No component talks to weather.php directly —
 *  they all go through this hook.
 *
 * ── Client identity ─────────────────────────────────────────────────────────
 *  Every call to weather.php includes ?cid=<clientId>.  The PHP backend
 *  stores this UUID alongside the search row so the recent-searches list
 *  only shows the current visitor's own history (see clientId.ts for the
 *  full explanation of the no-auth identity strategy).
 *
 * ── Exposed interface ────────────────────────────────────────────────────────
 *  search(q, u)           → fetch weather; returns true on success
 *  handleMyLocation()     → get browser GPS, then call search()
 *  handleUnitToggle(u)    → switch °F/°C, re-search last location
 *
 *  All three return Promise<boolean>.  The caller (App.tsx) uses the boolean
 *  to decide whether to refresh the recent-searches list.
 */

import { useState, useRef, useCallback } from 'react'
import { API_BASE } from '../constants/config'
import { getClientId } from '../utils/clientId'
import type { WeatherData, Unit } from '../types/weather'

export function useWeather() {

  /* ── State ──────────────────────────────────────────────────────── */

  const [query,       setQuery]       = useState('')
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState('')

  const [unit, setUnit] = useState<Unit>(() =>
    (localStorage.getItem('skylight_unit') as Unit) || 'F'
  )

  /*
   * lastQueryRef — stores the last successfully searched string so that
   * handleUnitToggle can re-run it in the new unit.
   * A ref (not state) because changing it must not trigger a re-render.
   */
  const lastQueryRef = useRef('')


  /* ── Actions ────────────────────────────────────────────────────── */

  /**
   * search — fetch weather for a location + unit combination.
   *
   * Passes the visitor's client ID (?cid=) so weather.php can store the
   * search under this visitor's identity in MySQL.
   *
   * @param q   Location text (city, ZIP, GPS coords "lat,lon", landmark)
   * @param u   Temperature unit: 'F' or 'C'
   * @returns   true if the fetch succeeded and weatherData was set
   */
  const search = useCallback(async (q: string, u: Unit): Promise<boolean> => {
    const trimmed = q.trim()
    if (!trimmed) {
      setError('Please enter a location to search.')
      return false
    }

    setLoading(true)
    setError('')
    lastQueryRef.current = trimmed

    try {
      /*
       * cid (client ID) is appended so the PHP backend can:
       *   1. Store this search under this visitor's identity
       *   2. Return only this visitor's recent searches later
       * See utils/clientId.ts for how the UUID is generated.
       */
      const url = `${API_BASE}/weather.php`
               + `?q=${encodeURIComponent(trimmed)}`
               + `&unit=${u}`
               + `&cid=${getClientId()}`

      const res  = await fetch(url)
      const data = await res.json()

      if (!data.success) {
        setError(data.error || 'Weather lookup failed. Please try again.')
        return false
      }

      setWeatherData(data)
      return true

    } catch {
      setError(
        'Could not reach the weather service. '
        + 'Check that the backend PHP files are deployed at: '
        + API_BASE
      )
      return false

    } finally {
      setLoading(false)
    }
  }, [])


  /**
   * handleMyLocation — get GPS coordinates from the browser, then search.
   *
   * Wraps the callback-based Geolocation API in a Promise so callers can
   * await the result and chain a side-effect (e.g. refresh recent searches).
   */
  const handleMyLocation = useCallback((): Promise<boolean> => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setError('Geolocation is not supported by your browser.')
        resolve(false)
        return
      }

      setLoading(true)
      setError('')

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          /* "lat, lon" string — weather.php detects this pattern and skips geocoding */
          const coords = `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`
          setQuery(coords)
          const ok = await search(coords, unit)
          resolve(ok)
        },
        () => {
          setLoading(false)
          setError('Location access denied. Allow location access or type a place manually.')
          resolve(false)
        },
        { timeout: 10_000 }
      )
    })
  }, [unit, search])


  /**
   * handleUnitToggle — switch between °F and °C.
   *
   * Saves the preference to localStorage so it survives page refreshes,
   * then re-fetches the last searched location in the new unit.
   */
  const handleUnitToggle = useCallback(async (newUnit: Unit): Promise<boolean> => {
    if (newUnit === unit) return false

    setUnit(newUnit)
    localStorage.setItem('skylight_unit', newUnit)

    if (lastQueryRef.current) {
      return search(lastQueryRef.current, newUnit)
    }
    return false
  }, [unit, search])


  return {
    query,        setQuery,
    weatherData,  setWeatherData,
    loading,
    error,        setError,
    unit,
    search,
    handleMyLocation,
    handleUnitToggle,
  }
}

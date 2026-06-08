/*
 * components/HistoricalSearch.tsx — Date-range historical weather search.
 *
 * Satisfies assessment 2.1 CREATE:
 *   "Allow user(s) to enter a location AND a date range and output temperature
 *    for that location within that date range. Store all this information
 *    into a database."
 *
 * What it does:
 *   1. User enters a location + start date + end date
 *   2. Client validates the dates before sending (fast feedback)
 *   3. POSTs to historical_weather.php which:
 *        - validates + geocodes the location
 *        - fetches from Open-Meteo Archive API (free, data back to 1940)
 *        - saves the search to the historical_searches MySQL table
 *   4. Displays a table: Date | High | Low | Condition | Precipitation
 *
 * Reuses: Button, Spinner, ErrorBanner from ./ui
 * Styling: .historical-* classes in App.css § 22
 *
 * Props:
 *   unit  — current temperature unit ('F' or 'C') from App.tsx
 */

import { useState } from 'react'
import { Button, ErrorBanner } from './ui'
import { getWeatherIcon } from '../utils/weatherIcons'
import { API_BASE } from '../constants/config'
import { getClientId } from '../utils/clientId'
import type { HistoricalResult } from '../types/weather'

interface HistoricalSearchProps {
  unit: 'F' | 'C'
}

export default function HistoricalSearch({ unit }: HistoricalSearchProps) {
  const [location,  setLocation]  = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate,   setEndDate]   = useState('')
  const [result,    setResult]    = useState<HistoricalResult | null>(null)
  const [loading,   setLoading]   = useState(false)
  const [error,     setError]     = useState('')

  /* 5 days ago — end date must be at least this far back (archive lag) */
  const maxEndDate = new Date(Date.now() - 5 * 86400_000).toISOString().split('T')[0]


  /* Client-side validation before hitting the server */
  function validate(): string | null {
    if (!location.trim())  return 'Please enter a location.'
    if (!startDate)        return 'Please choose a start date.'
    if (!endDate)          return 'Please choose an end date.'
    if (startDate > endDate)    return 'Start date must be on or before end date.'
    if (endDate > maxEndDate)   return `End date must be at least 5 days in the past (on or before ${maxEndDate}).`
    if (startDate < '1940-01-01') return 'Start date cannot be before 1940-01-01.'

    const days = (new Date(endDate).getTime() - new Date(startDate).getTime()) / 86400_000
    if (days > 90) return 'Date range cannot exceed 90 days.'

    return null
  }


  async function handleSearch() {
    const validationError = validate()
    if (validationError) { setError(validationError); return }

    setLoading(true)
    setError('')
    setResult(null)

    try {
      const url = `${API_BASE}/historical_weather.php`
                + `?q=${encodeURIComponent(location.trim())}`
                + `&start_date=${startDate}`
                + `&end_date=${endDate}`
                + `&unit=${unit}`
                + `&cid=${getClientId()}`

      const res  = await fetch(url)
      const data = await res.json() as HistoricalResult & { success: boolean; error?: string }

      if (!data.success) {
        setError(data.error ?? 'Historical weather lookup failed.')
        return
      }

      setResult(data)
    } catch {
      setError('Could not reach the server. Make sure the backend is deployed at: ' + API_BASE)
    } finally {
      setLoading(false)
    }
  }


  return (
    <div className="historical-section">

      <h3 className="section-label">HISTORICAL WEATHER</h3>
      <p className="historical-description">
        Look up past temperatures for any location. Enter a date range
        (up to 90 days, ending at least 5 days ago).
      </p>

      {/* ── Search form ──────────────────────────────────────────────── */}
      <div className="historical-form">

        {/* Location input — same style as the main search bar */}
        <input
          className="search-input historical-location"
          type="text"
          placeholder='City, ZIP, GPS coords, landmark…'
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          disabled={loading}
        />

        {/* Date range inputs */}
        <div className="historical-dates">
          <div className="historical-date-field">
            <label className="historical-date-label" htmlFor="hist-start">From</label>
            <input
              id="hist-start"
              className="historical-date-input"
              type="date"
              value={startDate}
              min="1940-01-01"
              max={maxEndDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={loading}
            />
          </div>

          <span className="historical-date-sep">→</span>

          <div className="historical-date-field">
            <label className="historical-date-label" htmlFor="hist-end">To</label>
            <input
              id="hist-end"
              className="historical-date-input"
              type="date"
              value={endDate}
              min={startDate || '1940-01-01'}
              max={maxEndDate}
              onChange={(e) => setEndDate(e.target.value)}
              disabled={loading}
            />
          </div>
        </div>

        <Button
          className="search-btn"
          onClick={handleSearch}
          loading={loading}
        >
          {loading ? 'Loading…' : 'Search History'}
        </Button>
      </div>

      {/* ── Error ────────────────────────────────────────────────────── */}
      {error && <ErrorBanner message={error} onDismiss={() => setError('')} />}

      {/* ── Results table ────────────────────────────────────────────── */}
      {result && (
        <div className="historical-results">

          {/* Location + range summary */}
          <p className="historical-summary">
            <strong>{result.location.city}</strong>
            {result.location.region && `, ${result.location.region}`}
            {result.location.country && `, ${result.location.country}`}
            {' · '}
            {result.startDate} → {result.endDate}
            {' · '}
            {result.days.length} days
          </p>

          <div className="historical-table-wrap">
            <table className="historical-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Condition</th>
                  <th>High</th>
                  <th>Low</th>
                  <th>Precip (mm)</th>
                </tr>
              </thead>
              <tbody>
                {result.days.map((day) => (
                  <tr key={day.date}>
                    <td className="hist-date">{day.date}</td>
                    <td className="hist-condition">
                      {/* isDay=1 for historical daily summaries */}
                      <span className="hist-icon">
                        {getWeatherIcon(day.wmoCode, 1, { size: 22 })}
                      </span>
                      {day.condition}
                    </td>
                    <td className="hist-high">{day.high}{result.unitSymbol}</td>
                    <td className="hist-low">{day.low}{result.unitSymbol}</td>
                    <td className="hist-precip">{day.precip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      )}

    </div>
  )
}

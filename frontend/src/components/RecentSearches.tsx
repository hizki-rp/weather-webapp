/*
 * components/RecentSearches.tsx — Saved-searches panel with full CRUD actions.
 *
 * CRUD operations demonstrated here:
 *   READ   — the searches list (loaded from MySQL via get_searches.php)
 *   UPDATE — the ✏ "Edit" button opens an inline form where the user can
 *            change the temperature unit for a saved search and click "Update".
 *            This is the explicit, user-initiated database UPDATE operation.
 *            The re-fetch writes: ON DUPLICATE KEY UPDATE temperature=…, unit=…
 *   UPDATE — the ↻ "Refresh" button silently re-fetches the latest temperature
 *            (same DB UPDATE, faster path — no unit change)
 *   DELETE — the 🗑 button calls delete_search.php (DELETE FROM weather_searches)
 *
 * Export (assessment 2.3):
 *   CSV and JSON export buttons convert the MySQL-sourced searches array into
 *   downloadable files — no extra API call needed.
 *
 * Styling: .recent-section, .recent-item, .recent-edit-row — App.css §§ 10, 23, 27
 */

import { useState } from 'react'
import Button from './ui/Button'
import type { RecentSearch } from '../types/weather'
import type { Unit } from '../types/weather'

interface RecentSearchesProps {
  searches:   RecentSearch[]
  deletingId: number | null
  loading:    boolean
  onRefresh:  (query: string) => void          // silent refresh (↻)
  onUpdate:   (query: string, unit: Unit) => void  // explicit UPDATE via edit form
  onDelete:   (id: number) => void
  onClearAll: () => void
}

export default function RecentSearches({
  searches,
  deletingId,
  loading,
  onRefresh,
  onUpdate,
  onDelete,
  onClearAll,
}: RecentSearchesProps) {
  return (
    <div className="recent-section">

      {/* Header: label | export buttons | clear-all */}
      <div className="recent-header-row">
        <h3 className="section-label">RECENT SEARCHES</h3>
        <div className="recent-header-actions">
          <button className="export-btn" onClick={() => exportCSV(searches)}  title="Export as CSV">↓ CSV</button>
          <button className="export-btn" onClick={() => exportJSON(searches)} title="Export as JSON">↓ JSON</button>
          <button className="clear-all-btn" onClick={onClearAll}>Clear all</button>
        </div>
      </div>

      {searches.map((s) => (
        <SearchRow
          key={s.id}
          search={s}
          isDeleting={deletingId === s.id}
          isRefreshing={loading}
          onRefresh={onRefresh}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      ))}
    </div>
  )
}


/* ── One row in the recent-searches list ───────────────────────────────────── */

interface SearchRowProps {
  search:       RecentSearch
  isDeleting:   boolean
  isRefreshing: boolean
  onRefresh:    (query: string) => void
  onUpdate:     (query: string, unit: Unit) => void
  onDelete:     (id: number) => void
}

function SearchRow({ search: s, isDeleting, isRefreshing, onRefresh, onUpdate, onDelete }: SearchRowProps) {
  const subtitle = [s.region, s.country].filter(Boolean).join(', ')

  /*
   * editMode — when true, the right side of the row shows the inline edit form
   * instead of the normal temp + action buttons.
   *
   * editUnit — the unit the user has selected in the edit form.
   * Initialised from the saved unit on the row so the toggle shows the current state.
   */
  const [editMode, setEditMode] = useState(false)
  const [editUnit, setEditUnit] = useState<Unit>((s.unit as Unit) || 'F')

  function handleUpdate() {
    onUpdate(s.query, editUnit)
    setEditMode(false)
  }

  return (
    <div className="recent-item">

      {/* Left side — always visible */}
      <div className="recent-left">
        <div className="recent-thumb">☁</div>
        <div className="recent-location">
          <p className="recent-city">{s.cityName || s.query}</p>
          {subtitle && <p className="recent-region">{subtitle}</p>}
        </div>
      </div>

      {editMode ? (
        /*
         * ── Inline UPDATE form ────────────────────────────────────────────
         * User explicitly changes the temperature unit and clicks "Update".
         * This triggers onUpdate(query, newUnit) → doSearch(query, newUnit)
         * → weather.php → ON DUPLICATE KEY UPDATE temperature=…, unit=…
         * That is the database-level UPDATE for this row.
         */
        <div className="recent-edit-row">
          <span className="recent-edit-label">Unit:</span>
          <div className="unit-toggle">
            <button
              className={`unit-btn ${editUnit === 'F' ? 'unit-active' : ''}`}
              onClick={() => setEditUnit('F')}
            >°F</button>
            <button
              className={`unit-btn ${editUnit === 'C' ? 'unit-active' : ''}`}
              onClick={() => setEditUnit('C')}
            >°C</button>
          </div>
          <Button
            className="action-btn"
            title="Save — re-fetches temperature in the selected unit and updates the database"
            onClick={handleUpdate}
            disabled={isRefreshing}
          >
            ✓
          </Button>
          <Button
            className="action-btn"
            title="Cancel edit"
            onClick={() => setEditMode(false)}
          >
            ✕
          </Button>
        </div>
      ) : (
        /* ── Normal row (READ state) ──────────────────────────────────── */
        <div className="recent-right">
          <span className="recent-temp">{s.temperature}°{s.unit}</span>

          {/*
           * REFRESH: re-fetches latest temperature in the current unit.
           * Triggers ON DUPLICATE KEY UPDATE in weather.php.
           */}
          <Button
            className="action-btn"
            title="Refresh — re-fetches latest weather and updates the database"
            onClick={() => onRefresh(s.query)}
            disabled={isRefreshing}
          >
            ↻
          </Button>

          {/*
           * EDIT: opens the inline form where the user can change the unit.
           * This is the explicit, visible UPDATE operation.
           */}
          <Button
            className="action-btn"
            title="Edit — change the temperature unit for this location"
            onClick={() => { setEditUnit((s.unit as Unit) || 'F'); setEditMode(true) }}
            disabled={isRefreshing || isDeleting}
          >
            ✏
          </Button>

          {/* DELETE operation */}
          <Button
            className="action-btn"
            title="Delete from database"
            onClick={() => onDelete(s.id)}
            loading={isDeleting}
            disabled={isDeleting}
          >
            {isDeleting ? '' : '🗑'}
          </Button>
        </div>
      )}

    </div>
  )
}


/* ── Export helpers (assessment 2.3 — Data Export) ─────────────────────────── */

function exportCSV(searches: RecentSearch[]) {
  const headers = ['ID', 'Query', 'City', 'Region', 'Country', 'Temperature', 'Unit', 'Searched At']
  const rows    = searches.map((s) => [
    s.id,
    `"${s.query.replace(/"/g, '""')}"`,
    `"${s.cityName.replace(/"/g, '""')}"`,
    `"${s.region.replace(/"/g, '""')}"`,
    `"${s.country.replace(/"/g, '""')}"`,
    s.temperature,
    s.unit,
    `"${s.searchedAt}"`,
  ])
  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
  downloadFile(csv, 'weather-searches.csv', 'text/csv')
}

function exportJSON(searches: RecentSearch[]) {
  downloadFile(JSON.stringify(searches, null, 2), 'weather-searches.json', 'application/json')
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url  = URL.createObjectURL(blob)
  const a    = document.createElement('a')
  a.href     = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

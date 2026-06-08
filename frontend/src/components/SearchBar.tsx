/*
 * components/SearchBar.tsx — Location search row.
 *
 * Full-width flex row beneath the header containing:
 *   • Magnifier icon + text input (stretches to fill remaining space)
 *   • ✕ clear button (shown only when the input has text)
 *   • "My location" button (uses browser Geolocation API)
 *   • "Search" button (calls the weather API)
 *
 * The component is stateless — it receives the current query value and
 * handlers as props so the parent (App.tsx) owns all the state.
 *
 * Keyboard: pressing Enter inside the input triggers onSearch.
 *
 * Styling: .search-bar, .search-input-wrap, .location-btn, .search-btn — App.css § 5
 *
 * Props:
 *   query          — current value of the text input
 *   onQueryChange  — called with the new string on every keystroke
 *   onSearch       — called when the user presses Enter or clicks Search
 *   onMyLocation   — called when the "My location" button is clicked
 *   loading        — disables all inputs and shows a spinner on Search
 */

import Button from './ui/Button'

interface SearchBarProps {
  query:         string
  onQueryChange: (q: string) => void
  onSearch:      () => void
  onMyLocation:  () => void
  loading:       boolean
}

export default function SearchBar({
  query,
  onQueryChange,
  onSearch,
  onMyLocation,
  loading,
}: SearchBarProps) {
  return (
    <div className="search-bar">

      {/* ── Input wrapper ──────────────────────────────────────────── */}
      <div className="search-input-wrap">

        {/* Magnifier icon inside the left edge of the input */}
        <span className="search-icon-prefix">⌕</span>

        <input
          className="search-input"
          type="text"
          placeholder='City, ZIP code, landmark, or "lat, lon"…'
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && onSearch()}
          disabled={loading}
          autoFocus
          aria-label="Location search"
        />

        {/* Inline ✕ clear button — only visible when the input is non-empty */}
        {query && (
          <button
            className="clear-input-btn"
            onClick={() => onQueryChange('')}
            title="Clear search"
            aria-label="Clear search input"
          >
            ✕
          </button>
        )}
      </div>

      {/* ── "My location" button ──────────────────────────────────── */}
      {/*
       * Uses Button from ui/ so it automatically disables while loading
       * and inherits the .location-btn CSS styles via className.
       */}
      <Button
        className="location-btn"
        onClick={onMyLocation}
        disabled={loading}
        leftIcon={<span className="btn-icon">◎</span>}
      >
        My location
      </Button>

      {/* ── "Search" button ───────────────────────────────────────── */}
      {/*
       * loading=true replaces the ⌕ icon with a spinner and changes the
       * label to "Searching…" — the parent controls the loading state.
       */}
      <Button
        className="search-btn"
        onClick={onSearch}
        loading={loading}
        leftIcon={<span className="btn-icon">⌕</span>}
      >
        {loading ? 'Searching…' : 'Search'}
      </Button>

    </div>
  )
}

/*
 * components/Header.tsx — App-wide top bar.
 *
 * Three-column CSS grid layout (see .header in App.css):
 *   Column 1 (left)   — brand block: cloud icon + "Skylight" + tagline
 *   Column 2 (center) — close / reset button (✕)
 *   Column 3 (right)  — unit toggle pill (°F / °C) + profile button
 *
 * The profile button uses a person SVG icon instead of text so it's
 * immediately recognisable as "my profile".  Clicking it opens the
 * SaveUserInfo modal where the user can create, update, or delete their profile.
 *
 * A filled/active state (.profile-btn--active) is applied when a profile
 * already exists in localStorage, giving subtle visual feedback.
 *
 * Styling: .header, .brand, .close-btn, .unit-toggle, .unit-btn, .profile-btn — App.css § 4
 *
 * Props:
 *   unit          — currently active unit ('F' or 'C')
 *   onUnitToggle  — called with 'F' or 'C' when a unit button is clicked
 *   onReset       — called when the ✕ button is clicked (clears weather data)
 *   onInfoClick   — called when the profile button is clicked (opens modal)
 *   hasProfile    — true when a profile is stored in localStorage; tints the button
 */

import type { Unit } from '../types/weather'

interface HeaderProps {
  unit:         Unit
  onUnitToggle: (unit: Unit) => void
  onInfoClick:  () => void
  hasProfile?:  boolean
}

export default function Header({
  unit,
  onUnitToggle,
  onInfoClick,
  hasProfile = false,
}: HeaderProps) {
  return (
    <header className="header">

      {/* ── Brand (left column) ──────────────────────────────────── */}
      <div className="brand">
        <div className="brand-icon">☁</div>
        <div className="brand-text">
          <span className="brand-name">Skylight</span>
          <span className="brand-sub">Weather by Hizkiyas Gebregiorgis</span>
        </div>
      </div>

      {/* ── Reset button (center column) ─────────────────────────── */}
      {/*
       * Clicking ✕ clears the current weather result and returns to the
       * welcome screen. It does NOT clear the search input or recent searches.
       */}



      {/* ── Right controls (right column) ────────────────────────── */}
      <div className="header-right">

        {/* Unit toggle pill */}
        <div className="unit-toggle">
          <button
            className={`unit-btn ${unit === 'F' ? 'unit-active' : ''}`}
            onClick={() => onUnitToggle('F')}
          >
            °F
          </button>
          <button
            className={`unit-btn ${unit === 'C' ? 'unit-active' : ''}`}
            onClick={() => onUnitToggle('C')}
          >
            °C
          </button>
        </div>

        {/*
         * Profile button — opens the SaveUserInfo modal.
         * Shows a person SVG icon so it's clearly a "user profile" button,
         * not an ambiguous "i" info symbol.
         * Gets .profile-btn--active class when a profile is already saved,
         * which slightly brightens the border to hint that a profile exists.
         */}
        <button
          className={`profile-btn ${hasProfile ? 'profile-btn--active' : ''}`}
          onClick={onInfoClick}
          title={hasProfile ? 'Edit your profile' : 'Create a profile'}
          aria-label="Profile"
        >
          <PersonIcon />
        </button>

      </div>
    </header>
  )
}


/* ─────────────────────────────────────────────────────────────────────────
   PersonIcon — minimal head + shoulders SVG.
   Private to this file; only used by the profile button above.
   ───────────────────────────────────────────────────────────────────────── */
function PersonIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {/* Head */}
      <circle cx="12" cy="7.5" r="4.5" />
      {/* Shoulders */}
      <path d="M2.5 21.5c0-4.7 4.3-8.5 9.5-8.5s9.5 3.8 9.5 8.5" />
    </svg>
  )
}

/*
 * components/WelcomeState.tsx — Empty-state / loading placeholder.
 *
 * Shown whenever no weather data is currently displayed:
 *   loading=false  →  Welcome illustration with helpful hint text
 *   loading=true   →  Large spinner + "Fetching weather…" message
 *
 * This keeps App.tsx clean — one conditional render handles both states:
 *   {!weatherData && <WelcomeState loading={loading} />}
 *
 * Styling: .welcome-state, .welcome-icon, .welcome-title, .welcome-sub — App.css § 15
 *          .spinner-large — App.css § 13
 *
 * Props:
 *   loading  — true while a fetch is in flight; switches to spinner mode
 */

import Spinner from './ui/Spinner'

interface WelcomeStateProps {
  loading?: boolean
}

export default function WelcomeState({ loading = false }: WelcomeStateProps) {
  return (
    <div className="welcome-state">
      {loading ? (
        <>
          <Spinner size="lg" />
          <p className="welcome-sub">Fetching weather…</p>
        </>
      ) : (
        <>
          {/* Large faded cloud icon as the empty-state illustration */}
          <div className="welcome-icon">☁</div>
          <p className="welcome-title">Search for a location to see weather</p>
          <p className="welcome-sub">
            Try a city name, ZIP code, GPS coordinates, or a famous landmark
          </p>
        </>
      )}
    </div>
  )
}

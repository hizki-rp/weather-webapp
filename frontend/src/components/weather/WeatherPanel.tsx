/*
 * components/weather/WeatherPanel.tsx — Left card: city, temperature, icon.
 *
 * Renders the large card on the left side of the main grid containing:
 *   • City name + region/country   (top-left)
 *   • Local date-time              (below city)
 *   • Big temperature number       (bottom-left)
 *   • Condition text + feels-like + hi/lo  (beside the number)
 *   • Weather icon (react-icons/wi)         (right side)
 *
 * The icon is rendered by WeatherIcon.tsx using the wmoCode + isDay from
 * the current conditions.  Styling: .weather-panel — App.css § 7
 */

import WeatherIcon from './WeatherIcon'
import { formatDatetime } from '../../utils/formatters'
import type { LocationInfo, CurrentConditions } from '../../types/weather'

interface WeatherPanelProps {
  location:   LocationInfo
  current:    CurrentConditions
  unitSymbol: string
  datetime:   string
}

export default function WeatherPanel({
  location,
  current,
  unitSymbol,
  datetime,
}: WeatherPanelProps) {
  const regionLine = [location.region, location.country].filter(Boolean).join(', ')

  return (
    <div className="weather-panel">

      <div className="weather-info">

        <div className="location-header">
          <h2 className="city-name">
            {location.city}
            {regionLine && <span className="city-region">{regionLine}</span>}
          </h2>
          <p className="datetime">{formatDatetime(datetime)}</p>
        </div>

        <div className="temp-row">
          <span className="temperature">
            {current.temp}
            <sup className="temp-unit">{unitSymbol}</sup>
          </span>
          <div className="weather-desc">
            <p className="condition-text">{current.condition}</p>
            <p className="feels-like">Feels like {current.feelsLike}{unitSymbol}</p>
            <p className="hi-lo">
              <span className="hi">↑ {current.hiToday}{unitSymbol}</span>
              &nbsp;
              <span className="lo">↓ {current.loToday}{unitSymbol}</span>
            </p>
          </div>
        </div>

      </div>

      {/* react-icons/wi icon chosen from wmoCode + isDay */}
      <WeatherIcon wmoCode={current.wmoCode} isDay={current.isDay} />

    </div>
  )
}

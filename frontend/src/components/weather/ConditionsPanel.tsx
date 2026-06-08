/*
 * components/weather/ConditionsPanel.tsx — Right card: detailed conditions.
 *
 * Renders the "CONDITIONS" card containing:
 *   • 2-column metric grid (humidity, wind, gusts, pressure, cloud, UV)
 *   • Sunrise / Sunset strip at the bottom
 *
 * All metric tile icons come from react-icons/wi — the same library used
 * for the main weather icon — so the visual style is consistent throughout.
 *
 * Styling: .conditions-panel, .conditions-grid, .cond-item — App.css § 8
 */

import type { ReactElement } from 'react'
import type { CurrentConditions } from '../../types/weather'
import {
  WiHumidity,    // 💧 relative humidity percentage
  WiStrongWind,  // ≋  wind speed + direction
  WiWindy,       // ≋  peak gust speed
  WiBarometer,   // ↑  atmospheric pressure in hPa
  WiCloudy,      // ☁  cloud cover percentage
  WiDaySunny,    // ☀  UV index
  WiSunrise,     // ▲  sunrise time
  WiSunset,      // ▼  sunset time
} from 'react-icons/wi'

interface ConditionsPanelProps {
  current: CurrentConditions
}

export default function ConditionsPanel({ current }: ConditionsPanelProps) {
  return (
    <div className="conditions-panel">

      <h3 className="panel-label">CONDITIONS</h3>

      <div className="conditions-grid">
        <MetricTile icon={<WiHumidity size={22} />}   label="Humidity"              value={current.humidity}   unit="%" />
        <MetricTile icon={<WiStrongWind size={22} />} label={`Wind · ${current.windDir}`} value={current.windSpeed} unit="mph" />
        <MetricTile icon={<WiWindy size={22} />}      label="Gusts"                 value={current.gusts}      unit="mph" />
        <MetricTile icon={<WiBarometer size={22} />}  label="Pressure"              value={current.pressure}   unit="hPa" />
        <MetricTile icon={<WiCloudy size={22} />}     label="Cloud cover"           value={current.cloudCover} unit="%" />
        <MetricTile icon={<WiDaySunny size={22} />}   label="UV index"              value={current.uvIndex} />
      </div>

      {/* Sunrise / Sunset strip — pushed to the bottom via margin-top: auto */}
      <div className="sun-row">
        <div className="sun-item">
          <span className="cond-label">
            <WiSunrise size={18} style={{ verticalAlign: 'middle' }} />
            {' '}Sunrise
          </span>
          <span className="cond-value">{current.sunrise}</span>
        </div>
        <div className="sun-divider" />
        <div className="sun-item">
          <span className="cond-label">
            <WiSunset size={18} style={{ verticalAlign: 'middle' }} />
            {' '}Sunset
          </span>
          <span className="cond-value">{current.sunset}</span>
        </div>
      </div>

    </div>
  )
}


/* ─────────────────────────────────────────────────────────────────────────
   MetricTile — a single condition tile (icon + label, value + unit).
   Private to this file.
   ───────────────────────────────────────────────────────────────────────── */
interface MetricTileProps {
  icon:   ReactElement
  label:  string
  value:  number
  unit?:  string
}

function MetricTile({ icon, label, value, unit }: MetricTileProps) {
  return (
    <div className="cond-item">
      <span className="cond-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {icon}
        {label}
      </span>
      <span className="cond-value">
        {value}
        {unit && <small> {unit}</small>}
      </span>
    </div>
  )
}

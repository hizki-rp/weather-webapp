/*
 * components/weather/ForecastCard.tsx — One day in the 5-day forecast strip.
 *
 * Uses getWeatherIcon() from utils/weatherIcons.tsx to render the condition icon.
 * Forecast cards always use isDay=1 (daytime icons) because they represent
 * the whole day, not a specific hour of it.
 *
 * The rain-probability row uses WiRaindrop from react-icons/wi for visual
 * consistency with the rest of the app's icon language.
 *
 * Styling: .forecast-card, .fc-day, .fc-date, etc. — App.css § 9
 */

import { WiRaindrop } from 'react-icons/wi'
import { getWeatherIcon } from '../../utils/weatherIcons'

interface ForecastCardProps {
  day:        string   // "Today" | "Fri" | …
  date:       string   // "Jun 4"
  wmoCode:    number   // WMO code → icon via weatherIcons.tsx
  condition:  string   // "Drizzle"
  high:       number
  low:        number
  rainChance: number   // 0–100 %
}

export default function ForecastCard({
  day,
  date,
  wmoCode,
  condition,
  high,
  low,
  rainChance,
}: ForecastCardProps) {
  return (
    <div className="forecast-card">
      <p className="fc-day">{day}</p>
      <p className="fc-date">{date}</p>

      {/*
       * isDay=1 → always shows daytime variant (sun, not moon).
       * Size 44 fills the card's icon slot without overflowing.
       */}
      <div className="fc-icon">
        {getWeatherIcon(wmoCode, 1, { size: 44 })}
      </div>

      <p className="fc-cond">{condition}</p>

      <p className="fc-temps">
        <strong className="fc-hi">{high}°</strong>
        <span   className="fc-lo">&nbsp;{low}°</span>
      </p>

      {/* Precipitation probability — WiRaindrop matches the weather icon family */}
      <p className="fc-rain">
        <WiRaindrop size={16} style={{ verticalAlign: 'middle' }} />
        {rainChance}%
      </p>
    </div>
  )
}

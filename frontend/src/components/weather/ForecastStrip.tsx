/*
 * components/weather/ForecastStrip.tsx — 5-day forecast section.
 *
 * The full-width card below the main grid that contains the "5-DAY FORECAST"
 * heading and a row of 5 ForecastCard components.
 *
 * Responsibilities:
 *   • Convert each ForecastDay's ISO date string + array index to a
 *     human-readable day/date label (via getForecastLabels from formatters.ts)
 *   • Pass the computed labels and the raw forecast data to ForecastCard
 *
 * Styling: .forecast-section, .section-label, .forecast-row — App.css § 9
 *
 * Props:
 *   forecast    — array of up to 5 ForecastDay objects from the weather API
 *   unitSymbol  — "°F" or "°C" (not currently displayed here, but available
 *                  if we want to add a unit label to the card in the future)
 */

import ForecastCard from './ForecastCard'
import { getForecastLabels } from '../../utils/formatters'
import type { ForecastDay } from '../../types/weather'

interface ForecastStripProps {
  forecast:   ForecastDay[]
  unitSymbol: string
}

export default function ForecastStrip({ forecast }: ForecastStripProps) {
  return (
    <div className="forecast-section">

      <h3 className="section-label">5-DAY FORECAST</h3>

      <div className="forecast-row">
        {forecast.map((day, i) => {
          const { day: dayLabel, date: dateLabel } = getForecastLabels(day.date, i)
          return (
            <ForecastCard
              key={day.date}
              day={dayLabel}
              date={dateLabel}
              wmoCode={day.wmoCode}
              condition={day.condition}
              high={day.high}
              low={day.low}
              rainChance={day.rainChance}
            />
          )
        })}
      </div>

    </div>
  )
}

/*
 * components/weather/WeatherIcon.tsx — Large current-conditions icon.
 *
 * Renders the weather icon on the right side of the WeatherPanel card.
 * Delegates icon selection to getWeatherIcon() in utils/weatherIcons.tsx,
 * which maps WMO codes to the appropriate react-icons/wi component.
 *
 * The icon inherits `color: currentColor` from the parent, so it renders
 * white against the dark card background without any extra CSS.
 *
 * Props:
 *   wmoCode  — WMO weather code (0–99) from Open-Meteo / weather.php
 *   isDay    — 1 = daytime, 0 = nighttime (affects sun/moon variants)
 */

import { getWeatherIcon } from '../../utils/weatherIcons'

interface WeatherIconProps {
  wmoCode: number
  isDay:   number
}

export default function WeatherIcon({ wmoCode, isDay }: WeatherIconProps) {
  return (
    <div className="weather-icon-wrap">
      {/*
       * Size 110: large enough to be prominent in the card but not so large
       * that it overwhelms the temperature number beside it.
       * The Wi SVG is already crisp at any size.
       */}
      {getWeatherIcon(wmoCode, isDay, { size: 110 })}
    </div>
  )
}

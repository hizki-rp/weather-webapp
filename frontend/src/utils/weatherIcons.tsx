/*
 * utils/weatherIcons.tsx — WMO weather code → react-icons/wi component.
 *
 * ── Why react-icons/wi? ────────────────────────────────────────────────────
 *  The "Weather Icons" (wi) set inside react-icons was purpose-built for
 *  weather applications. It has:
 *    • Day AND night variants (WiDaySunny vs WiNightClear, WiDayCloudy vs
 *      WiNightAltCloudy) — crucial for showing the right icon at night
 *    • Every WMO condition: drizzle, sleet, snow, fog, showers, thunderstorm
 *    • Metric icons: humidity, barometer, wind, sunrise, sunset
 *    • All SVG — scales to any size, inherits CSS `color` via currentColor
 *
 * ── How to use ─────────────────────────────────────────────────────────────
 *  Import getWeatherIcon() wherever you need a condition icon:
 *
 *    import { getWeatherIcon } from '../../utils/weatherIcons'
 *    <div>{getWeatherIcon(wmoCode, isDay, { size: 82 })}</div>
 *
 *  Import individual metric icons (humidity, wind, …) directly:
 *
 *    import { WiHumidity, WiStrongWind } from 'react-icons/wi'
 *    <WiHumidity size={20} />
 *
 * ── WMO code reference ──────────────────────────────────────────────────────
 *   0        Clear sky
 *   1        Mainly clear
 *   2        Partly cloudy
 *   3        Overcast
 *   45, 48   Fog / icy fog
 *   51–55    Drizzle (light → heavy)
 *   56–57    Freezing drizzle
 *   61–65    Rain (light → heavy)
 *   66–67    Freezing rain
 *   71–77    Snow / snow grains
 *   80–82    Rain showers
 *   85–86    Snow showers
 *   95       Thunderstorm
 *   96, 99   Thunderstorm with hail
 */

import type { ReactElement } from 'react'
import {
  WiDaySunny,       // code 0–1, daytime
  WiNightClear,     // code 0–1, nighttime
  WiDayCloudy,      // code 2, daytime (sun + cloud)
  WiNightAltCloudy, // code 2, nighttime (moon + cloud)
  WiCloudy,         // code 3 — full overcast
  WiFog,            // code 45, 48 — fog / icy fog
  WiSprinkle,       // code 51–55 — drizzle
  WiSleet,          // code 56–57, 66–67 — freezing drizzle / freezing rain
  WiRain,           // code 61–65 — rain
  WiSnow,           // code 71–77, 85–86 — snow
  WiShowers,        // code 80–82 — rain showers
  WiThunderstorm,   // code 95–99 — thunderstorm (with or without hail)
} from 'react-icons/wi'

/** Props accepted by getWeatherIcon */
interface WeatherIconOptions {
  /** Width and height of the SVG in pixels. Defaults to 82. */
  size?: number
}

/**
 * getWeatherIcon — return the correct react-icons/wi component for a WMO code.
 *
 * The isDay flag (1 = day, 0 = night) affects codes 0, 1, and 2 so that
 * callers see a sun during the day and a moon at night.
 *
 * @param wmoCode  WMO weather code (integer, 0–99) from Open-Meteo
 * @param isDay    1 = daytime, 0 = nighttime
 * @param opts     Optional size override
 * @returns        A JSX element — render it directly: {getWeatherIcon(code, day)}
 */
export function getWeatherIcon(
  wmoCode: number,
  isDay:   number,
  opts:    WeatherIconOptions = {},
): ReactElement {
  const size = opts.size ?? 82

  /* Clear sky (day/night) */
  if (wmoCode === 0 || wmoCode === 1) {
    return isDay ? <WiDaySunny size={size} /> : <WiNightClear size={size} />
  }

  /* Partly cloudy (day/night) */
  if (wmoCode === 2) {
    return isDay ? <WiDayCloudy size={size} /> : <WiNightAltCloudy size={size} />
  }

  /* Overcast */
  if (wmoCode === 3)           return <WiCloudy size={size} />

  /* Fog / icy fog */
  if (wmoCode <= 48)           return <WiFog size={size} />

  /* Drizzle — light to heavy */
  if (wmoCode <= 55)           return <WiSprinkle size={size} />

  /* Freezing drizzle */
  if (wmoCode <= 57)           return <WiSleet size={size} />

  /* Rain — light to heavy */
  if (wmoCode <= 65)           return <WiRain size={size} />

  /* Freezing rain */
  if (wmoCode <= 67)           return <WiSleet size={size} />

  /* Snow — all variants including grains and showers */
  if (wmoCode <= 77)           return <WiSnow size={size} />

  /* Rain showers */
  if (wmoCode <= 82)           return <WiShowers size={size} />

  /* Snow showers */
  if (wmoCode <= 86)           return <WiSnow size={size} />

  /* Thunderstorm (with or without hail) — codes 95, 96, 99 */
  return <WiThunderstorm size={size} />
}

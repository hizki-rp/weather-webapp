/*
 * types/weather.ts — Shared TypeScript interfaces for the Skylight Weather App.
 *
 * Every component and hook that deals with weather data imports from here.
 * Having one source of truth prevents type drift between the PHP response shape
 * and what the React components expect.
 */

/** Temperature unit — either Fahrenheit or Celsius */
export type Unit = 'F' | 'C'

/** One day in the 5-day forecast strip */
export interface ForecastDay {
  date:       string   // "2025-06-04"   — ISO date from Open-Meteo
  wmoCode:    number   // WMO weather code 0–99; mapped to icon in weatherIcons.tsx
  condition:  string   // "Drizzle"
  high:       number   // daily high temperature (in current unit)
  low:        number   // daily low temperature
  rainChance: number   // precipitation probability 0–100 %
  sunrise:    string   // "6:04 AM"
  sunset:     string   // "6:38 PM"
  uvIndex:    number
  gusts:      number   // peak wind gust in mph
}

/** Real-time conditions — maps directly to the `current` block from weather.php */
export interface CurrentConditions {
  temp:       number
  feelsLike:  number
  condition:  string   // e.g. "Partly cloudy"
  wmoCode:    number   // WMO weather code 0–99; mapped to icon in weatherIcons.tsx
  humidity:   number   // % relative humidity
  windSpeed:  number   // mph
  windDir:    string   // compass abbreviation: "N" | "NE" | "E" | … | "NW"
  pressure:   number   // hPa (surface pressure)
  cloudCover: number   // %
  uvIndex:    number
  sunrise:    string   // "6:04 AM"
  sunset:     string   // "6:38 PM"
  hiToday:    number   // today's high
  loToday:    number   // today's low
  gusts:      number   // peak gusts in mph
  isDay:      number   // 1 = daytime, 0 = nighttime (from Open-Meteo)
}

/** Resolved location info returned by the geocoder */
export interface LocationInfo {
  city:     string
  region:   string   // state or administrative region
  country:  string
  lat:      number
  lon:      number
  timezone: string   // IANA timezone name, e.g. "Africa/Addis_Ababa"
}

/** Full weather payload returned by weather.php on a successful request */
export interface WeatherData {
  location:   LocationInfo
  current:    CurrentConditions
  unit:       Unit
  unitSymbol: string       // "°F" or "°C"
  forecast:   ForecastDay[]
  datetime:   string       // ISO local time: "2025-06-04T22:30"
  searchId:   number | null
}

/** One day returned by historical_weather.php */
export interface HistoricalDay {
  date:       string   // "2024-06-04"
  high:       number   // daily high temperature (in current unit)
  low:        number   // daily low temperature
  wmoCode:    number   // WMO code → react-icons/wi via weatherIcons.tsx
  condition:  string   // "Rain", "Clear sky", etc.
  precip:     number   // precipitation in mm
}

/** Full response from historical_weather.php */
export interface HistoricalResult {
  location:   { city: string; region: string; country: string }
  days:       HistoricalDay[]
  unit:       Unit
  unitSymbol: string
  startDate:  string
  endDate:    string
}

/** One row from the weather_searches MySQL table */
export interface RecentSearch {
  id:          number
  query:       string   // raw text the user typed, e.g. "Paris" or "90210"
  cityName:    string
  region:      string
  country:     string
  temperature: number
  unit:        string
  searchedAt:  string   // "2025-06-04 14:30:00"
}

/*
 * components/weather/index.ts — Barrel export for weather components.
 *
 * Allows a single import line in App.tsx:
 *   import { WeatherPanel, ConditionsPanel, ForecastStrip } from './components/weather'
 */
export { default as WeatherPanel }    from './WeatherPanel'
export { default as ConditionsPanel } from './ConditionsPanel'
export { default as ForecastStrip }   from './ForecastStrip'

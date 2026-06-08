/*
 * utils/formatters.ts — Pure helper functions for formatting dates and times.
 *
 * These have no React state or side-effects — they take a value and return
 * a string. Keeping them here (instead of inline in components) means they
 * can be tested independently and reused across any component that needs them.
 */

import type { ForecastDay } from '../types/weather'

/**
 * formatDatetime — Convert an Open-Meteo ISO local-time string to a
 * human-readable "Thu 10:30 PM · local" label.
 *
 * Open-Meteo returns times like "2025-06-04T22:30" in the location's
 * local timezone (not UTC). We parse the components manually to avoid
 * the browser re-interpreting the string as UTC, which would show the
 * wrong day name on machines whose local zone differs from the location.
 *
 * @param isoStr  ISO datetime string, e.g. "2025-06-04T22:30"
 * @returns       Formatted string like "Thu 10:30 PM · local", or "" on failure
 */
export function formatDatetime(isoStr: string): string {
  if (!isoStr) return ''

  const [datePart, timePart] = isoStr.split('T')
  if (!datePart || !timePart) return ''

  const [year, month, day] = datePart.split('-').map(Number)
  const [hour, min]        = timePart.split(':').map(Number)

  /* Build a Date using LOCAL date components just to get the weekday name */
  const weekday = new Date(year, month - 1, day)
    .toLocaleDateString('en-US', { weekday: 'short' })  // "Thu"

  /* Format time as 12-hour manually to avoid timezone ambiguity */
  const ampm = hour >= 12 ? 'PM' : 'AM'
  const h12  = hour % 12 || 12
  const mins = String(min).padStart(2, '0')

  return `${weekday} ${h12}:${mins} ${ampm} · local`
}

/**
 * getForecastLabels — Derive the day name and short calendar date from
 * an ISO date string and its index in the forecast array.
 *
 * Index 0 always shows "Today" regardless of the weekday.
 * Indices 1–4 show the abbreviated weekday ("Fri", "Sat", …).
 *
 * We append T12:00:00 to the date string before parsing so the Date object
 * uses local noon, avoiding off-by-one errors caused by timezone offsets
 * that can push midnight dates into the previous day.
 *
 * @param dateStr  ISO date string from Open-Meteo, e.g. "2025-06-04"
 * @param index    Position in the forecast array (0 = today)
 * @returns        { day: "Today" | "Fri", date: "Jun 4" }
 */
export function getForecastLabels(
  dateStr: ForecastDay['date'],
  index:   number,
): { day: string; date: string } {
  const d = new Date(dateStr + 'T12:00:00')

  const day  = index === 0
    ? 'Today'
    : d.toLocaleDateString('en-US', { weekday: 'short' })   // "Fri"

  const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })  // "Jun 4"

  return { day, date }
}

<?php
/*
 * helpers.php — Shared utility functions for all API endpoints.
 *
 * Every PHP file in backend/api/ includes this file:
 *   require_once 'helpers.php';
 *
 * Keeping these here (instead of repeating them in every endpoint) means
 * a bug fix or improvement only needs to happen in one place.
 *
 * Functions:
 *   fetchJson()            — HTTP GET → decoded JSON (used for Nominatim + Open-Meteo)
 *   getWeatherCondition()  — WMO code → condition text (used by weather + historical)
 *   degreesToCardinal()    — wind degrees → N/NE/E/… compass label
 *   formatTime()           — "2025-06-04T06:04" → "6:04 AM"
 */


/**
 * fetchJson — Make an HTTP GET request and return decoded JSON.
 *
 * Uses cURL when available (better SSL handling on some hosts), with a
 * fallback to file_get_contents (requires allow_url_fopen=On).
 * Sets a descriptive User-Agent for Nominatim (required by their ToS).
 * Returns null on network failure; empty array [] when the server responds
 * but returns no results (distinct from a network error).
 *
 * @param  string  $url      Full URL to fetch
 * @param  int     $timeout  Max seconds to wait (default 8)
 * @return array|null        null = network/parse failure; [] = empty result
 */
function fetchJson(string $url, int $timeout = 8): ?array
{
    $raw = null;

    /* ── Try cURL first ──────────────────────────────────────────────── */
    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_USERAGENT      => 'SkylightWeatherApp/1.0 (contact@skylightapp.dev)',
            CURLOPT_SSL_VERIFYPEER => false,   // shared hosting certs often fail peer verify
            CURLOPT_SSL_VERIFYHOST => 0,
        ]);
        $result = curl_exec($ch);
        $err    = curl_error($ch);
        curl_close($ch);
        if ($result !== false && $err === '') {
            $raw = $result;
        }
    }

    /* ── Fallback: file_get_contents (needs allow_url_fopen=On) ─────── */
    if ($raw === null || $raw === '') {
        $ctx = stream_context_create([
            'http' => [
                'header'        => "User-Agent: SkylightWeatherApp/1.0 (contact@skylightapp.dev)\r\n",
                'timeout'       => $timeout,
                'ignore_errors' => true,
            ],
        ]);
        $result = @file_get_contents($url, false, $ctx);
        if ($result !== false) {
            $raw = $result;
        }
    }

    if ($raw === null || $raw === '') return null;

    $decoded = json_decode($raw, true);
    return (json_last_error() === JSON_ERROR_NONE) ? $decoded : null;
}


/**
 * getWeatherCondition — Map a WMO weather code to a text label.
 *
 * The WMO (World Meteorological Organization) codes are the international
 * standard Open-Meteo uses for its weather_code field.
 * isDay (1 = day, 0 = night) affects the label for codes 0–2.
 *
 * Returns only the condition text — icons are handled by the React
 * frontend via weatherIcons.tsx (react-icons/wi).
 *
 * @param  int $code   WMO code (0–99)
 * @param  int $isDay  1 = daytime, 0 = nighttime
 * @return string      Human-readable condition label
 */
function getWeatherCondition(int $code, int $isDay): string
{
    $map = [
        0  => $isDay ? 'Clear sky'           : 'Clear night',
        1  => $isDay ? 'Mainly clear'        : 'Mainly clear night',
        2  => 'Partly cloudy',
        3  => 'Overcast',
        45 => 'Foggy',
        48 => 'Icy fog',
        51 => 'Light drizzle',
        53 => 'Drizzle',
        55 => 'Heavy drizzle',
        56 => 'Light freezing drizzle',
        57 => 'Freezing drizzle',
        61 => 'Light rain',
        63 => 'Rain',
        65 => 'Heavy rain',
        66 => 'Light freezing rain',
        67 => 'Freezing rain',
        71 => 'Light snow',
        73 => 'Snow',
        75 => 'Heavy snow',
        77 => 'Snow grains',
        80 => 'Rain showers',
        81 => 'Rain showers',
        82 => 'Heavy rain showers',
        85 => 'Snow showers',
        86 => 'Heavy snow showers',
        95 => 'Thunderstorm',
        96 => 'Thunderstorm with hail',
        99 => 'Thunderstorm, heavy hail',
    ];

    return $map[$code] ?? 'Unknown';
}


/**
 * degreesToCardinal — Convert wind direction degrees (0–360) to compass label.
 *
 * Divides the compass into 8 equal sectors of 45° each.
 * Example: 0° or 360° → "N", 90° → "E", 225° → "SW"
 *
 * @param  float  $deg  Wind direction in degrees
 * @return string       One of: N NE E SE S SW W NW
 */
function degreesToCardinal(float $deg): string
{
    $dirs  = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    return $dirs[(int) round($deg / 45) % 8];
}


/**
 * formatTime — Extract "6:04 AM" from an ISO datetime string.
 *
 * Open-Meteo returns sunrise/sunset as "2025-06-04T06:04" in the
 * location's local timezone.  We parse manually (not with strtotime)
 * to avoid the server's timezone shifting the value.
 *
 * @param  string $isoStr  e.g. "2025-06-04T06:04"
 * @return string          e.g. "6:04 AM"  — empty string if input is empty
 */
function formatTime(string $isoStr): string
{
    if ($isoStr === '') return '';
    $parts = explode('T', $isoStr);
    if (count($parts) < 2) return '';
    [$hourStr, $minStr] = array_pad(explode(':', $parts[1]), 2, '00');
    $hour = (int) $hourStr;
    $min  = (int) $minStr;
    $ampm = $hour >= 12 ? 'PM' : 'AM';
    $h12  = $hour % 12 ?: 12;
    return sprintf('%d:%02d %s', $h12, $min, $ampm);
}

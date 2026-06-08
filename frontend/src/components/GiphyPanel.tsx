/*
 * components/GiphyPanel.tsx — Weather-themed GIF from the Giphy API.
 *
 * Satisfies assessment 2.2 API Integration — creative extra API.
 * "Be creative by using any additional APIs."
 *
 * What it does:
 *   1. Receives the WMO weather code from App.tsx (weatherData.current.wmoCode)
 *   2. Sends it to giphy.php, which maps the code → a search term → Giphy result
 *   3. Shows the GIF with its search query label and required Giphy attribution
 *
 * WMO → search term examples (full mapping is in giphy.php):
 *   0        → "bright sunny day outside"
 *   61–65    → "heavy rain storm"
 *   71–75    → "heavy snowfall blizzard"
 *   95–99    → "thunderstorm lightning dramatic"
 *
 * Renders nothing while loading, on error, or if the key is not configured.
 *
 * Props:
 *   wmoCode — WMO weather code 0–99 from the current conditions
 *
 * Styling: .giphy-panel, .giphy-img — App.css § 25
 */

import { useEffect, useState } from 'react'
import { API_BASE } from '../constants/config'

interface GiphyPanelProps {
  wmoCode: number
}

interface GifData {
  url:         string
  title:       string
  searchQuery: string
}

export default function GiphyPanel({ wmoCode }: GiphyPanelProps) {
  const [gif, setGif] = useState<GifData | null>(null)

  /* Re-fetch whenever the weather condition changes */
  useEffect(() => {
    setGif(null)
    fetch(`${API_BASE}/giphy.php?wmo=${wmoCode}`)
      .then(r => r.json())
      .then(data => { if (data.success && data.url) setGif(data) })
      .catch(() => { /* non-critical — silently skip */ })
  }, [wmoCode])

  if (!gif) return null

  return (
    <div className="giphy-panel">

      <div className="giphy-header-row">
        <h3 className="section-label">WEATHER VIBE</h3>
        <span className="giphy-query">"{gif.searchQuery}"</span>
      </div>

      <div className="giphy-content">
        <img
          className="giphy-img"
          src={gif.url}
          alt={gif.title || 'Weather GIF'}
          loading="lazy"
        />

        {/* Giphy attribution is required by their terms of service */}
        <p className="giphy-attribution">
          Powered by{' '}
          <a
            className="giphy-link"
            href="https://giphy.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            GIPHY
          </a>
        </p>
      </div>

    </div>
  )
}

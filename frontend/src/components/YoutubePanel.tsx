/*
 * components/YoutubePanel.tsx — Weather-related YouTube videos for the location.
 *
 * Satisfies assessment 2.2 API Integration:
 * "Provide Youtube videos of the location user chose."
 *
 * What it does:
 *   1. Receives the city name + weather condition from App.tsx
 *   2. Fetches up to 3 relevant videos from youtube.php (API key is server-side)
 *   3. Shows clickable thumbnail cards
 *   4. Clicking a thumbnail expands an embedded YouTube iframe (no key needed
 *      for the embed itself — YouTube embed URLs are public)
 *
 * Search strategy (done in youtube.php):
 *   Query = "<condition> weather <city>"
 *   e.g. "Heavy rain weather Paris" → local weather news & forecast videos
 *
 * Renders nothing while loading, on error, or if no videos are returned.
 *
 * Props:
 *   location  — city name, e.g. "Paris"
 *   condition — current weather condition text, e.g. "Heavy rain"
 *
 * Styling: .youtube-panel, .yt-cards, .yt-card, .yt-thumb-wrap, .yt-iframe — App.css § 26
 */

import { useEffect, useState } from 'react'
import { API_BASE } from '../constants/config'

interface YoutubePanelProps {
  location:  string
  condition: string
}

interface Video {
  videoId:      string
  title:        string
  channelTitle: string
  thumbnail:    string
}

export default function YoutubePanel({ location, condition }: YoutubePanelProps) {
  const [videos,      setVideos]      = useState<Video[]>([])
  const [activeId,    setActiveId]    = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  /* Re-fetch whenever location or condition changes */
  useEffect(() => {
    if (!location) return
    setVideos([])
    setActiveId(null)
    fetch(
      `${API_BASE}/youtube.php`
      + `?location=${encodeURIComponent(location)}`
      + `&condition=${encodeURIComponent(condition)}`
    )
      .then(r => r.json())
      .then(data => {
        if (data.success) {
          setVideos(data.videos)
          setSearchQuery(data.searchQuery)
        }
      })
      .catch(() => { /* non-critical */ })
  }, [location, condition])

  if (videos.length === 0) return null

  return (
    <div className="youtube-panel">

      <div className="yt-header-row">
        <h3 className="section-label">WEATHER VIDEOS</h3>
        {searchQuery && <span className="yt-query">"{searchQuery}"</span>}
      </div>

      <div className="yt-cards">
        {videos.map(v => (
          <div key={v.videoId} className="yt-card">

            {activeId === v.videoId ? (
              /*
               * Embedded player — shown after the user clicks the thumbnail.
               * autoplay=1 starts the video immediately.
               * The embed URL is public (no API key required).
               */
              <iframe
                className="yt-iframe"
                src={`https://www.youtube.com/embed/${v.videoId}?autoplay=1`}
                title={v.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              /* Thumbnail + play button overlay */
              <div
                className="yt-thumb-wrap"
                role="button"
                tabIndex={0}
                onClick={() => setActiveId(v.videoId)}
                onKeyDown={(e) => e.key === 'Enter' && setActiveId(v.videoId)}
              >
                <img
                  className="yt-thumb"
                  src={v.thumbnail}
                  alt={v.title}
                  loading="lazy"
                />
                <div className="yt-play-btn" aria-label="Play video">▶</div>
              </div>
            )}

            <div className="yt-meta">
              <p className="yt-title" title={v.title}>{v.title}</p>
              <p className="yt-channel">{v.channelTitle}</p>
            </div>

          </div>
        ))}
      </div>

    </div>
  )
}

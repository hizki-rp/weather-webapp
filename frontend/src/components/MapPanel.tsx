/*
 * components/MapPanel.tsx — Interactive map using Leaflet.js + OpenStreetMap.
 *
 * Satisfies assessment 2.2 API Integration:
 * "Provide Google Map data of the location."
 *
 * Uses Leaflet.js (open-source) with OpenStreetMap tiles (free, no API key).
 * The map re-centres whenever the searched location changes.
 *
 * Props:
 *   lat      — latitude from geocoder
 *   lon      — longitude from geocoder
 *   cityName — used for the map marker popup label
 *
 * Styling: .map-panel, .map-header-row, .map-container — App.css § 24
 */

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

/*
 * Fix Leaflet's default marker icon paths.
 * Leaflet expects marker images at a specific URL that doesn't work with
 * Vite's asset pipeline. We point it to the CDN copies instead.
 */
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

interface MapPanelProps {
  lat:      number
  lon:      number
  cityName: string
}

export default function MapPanel({ lat, lon, cityName }: MapPanelProps) {
  /* Ref to the div that Leaflet will render into */
  const containerRef = useRef<HTMLDivElement>(null)

  /* Ref to the Leaflet map instance so we can update it without re-creating */
  const mapRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || !lat || !lon) return

    if (!mapRef.current) {
      /*
       * First render — create the map.
       * zoomControl: true  — +/- buttons
       * scrollWheelZoom: false — don't hijack the page scroll on mobile
       */
      mapRef.current = L.map(containerRef.current, {
        center:          [lat, lon],
        zoom:            13,
        scrollWheelZoom: false,
      })

      /* OpenStreetMap tile layer — free, no API key required */
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:
          '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(mapRef.current)
    } else {
      /* Subsequent renders — just pan to the new location */
      mapRef.current.setView([lat, lon], 13)
      mapRef.current.eachLayer((layer) => {
        if (layer instanceof L.Marker) mapRef.current!.removeLayer(layer)
      })
    }

    /* Drop a marker at the searched location with a popup showing the city name */
    L.marker([lat, lon])
      .addTo(mapRef.current)
      .bindPopup(`<strong>${cityName}</strong>`)
      .openPopup()

    /* Cleanup: destroy the map when the component unmounts */
    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [lat, lon, cityName])

  if (!lat || !lon) return null

  return (
    <div className="map-panel">

      <div className="map-header-row">
        <h3 className="section-label">LOCATION MAP</h3>
        {/* Plain OpenStreetMap link — no API key needed */}
        <a
          className="map-open-link"
          href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}&zoom=13`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open in OpenStreetMap ↗
        </a>
      </div>

      {/*
       * Leaflet renders into this div.
       * It must have an explicit height — Leaflet won't render into a 0-height container.
       * Height is set via .map-container in App.css.
       */}
      <div ref={containerRef} className="map-container" />

    </div>
  )
}

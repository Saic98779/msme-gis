"use client"

import { useEffect, useRef } from "react"
import type { GeoPoint } from "@/lib/api/geo"
import { colorOf } from "@/lib/map-filters"
import "leaflet/dist/leaflet.css"

// Telangana center
const CENTER: [number, number] = [17.9, 79.3]
const ZOOM = 7

export function MsmeMap({
  points,
  onSelect,
  focus,
}: {
  points: GeoPoint[]
  onSelect?: (p: GeoPoint) => void
  focus?: GeoPoint | null
}) {
  const elRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const layerRef = useRef<any>(null)
  const canvasRef = useRef<any>(null)
  const LRef = useRef<any>(null)
  const selRef = useRef(onSelect)
  selRef.current = onSelect

  // init once
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const L = (await import("leaflet")).default
      if (cancelled || !elRef.current || mapRef.current) return
      LRef.current = L
      const map = L.map(elRef.current, { center: CENTER, zoom: ZOOM, zoomControl: true, preferCanvas: true })
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map)

      // Telangana state boundary — thick outline
      try {
        const res = await fetch("/telangana.geojson")
        const gj = await res.json()
        if (!cancelled) {
          const boundary = L.geoJSON(gj, {
            style: { color: "#1d4ed8", weight: 3, opacity: 0.9, fill: false },
            interactive: false,
          }).addTo(map)
          map.fitBounds(boundary.getBounds(), { padding: [20, 20] })
        }
      } catch {
        /* boundary is cosmetic — ignore load failure */
      }

      // dedicated canvas renderer for the dense dot layer
      // tolerance expands click hit-testing beyond the tiny dot radius
      canvasRef.current = L.canvas({ padding: 0.5, tolerance: 6 })
      layerRef.current = L.layerGroup().addTo(map)
      mapRef.current = map
      renderPoints()
    })()
    return () => {
      cancelled = true
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function renderPoints() {
    const L = LRef.current
    const layer = layerRef.current
    if (!L || !layer) return
    layer.clearLayers()
    for (const p of points) {
      const m = L.circleMarker([p.lat, p.lng], {
        renderer: canvasRef.current,
        radius: 2.5,
        weight: 0,
        fillColor: colorOf(p),
        fillOpacity: 0.85,
      })
      m.on("click", () => selRef.current?.(p))
      layer.addLayer(m)
    }
  }

  // re-render on points change
  useEffect(() => {
    renderPoints()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points])

  // pan to the selected point
  useEffect(() => {
    const map = mapRef.current
    if (map && focus) map.setView([focus.lat, focus.lng], Math.max(map.getZoom(), 13), { animate: true })
  }, [focus])

  return <div ref={elRef} className="h-full w-full" />
}

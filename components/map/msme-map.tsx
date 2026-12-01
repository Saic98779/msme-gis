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
  circle,
}: {
  points: GeoPoint[]
  onSelect?: (p: GeoPoint) => void
  focus?: GeoPoint | null
  circle?: { lat: number; lng: number; radiusKm: number } | null
}) {
  const elRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const layerRef = useRef<any>(null)
  const canvasRef = useRef<any>(null)
  const highlightRef = useRef<any>(null)
  const circleRef = useRef<any>(null)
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
        radius: 1,
        weight: 0,
        fillColor: colorOf(p),
        fillOpacity: 0.9,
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

  // pan to + highlight the selected point with a pulsing ring overlay
  useEffect(() => {
    const map = mapRef.current
    const L = LRef.current
    if (!map || !L) return
    if (highlightRef.current) {
      map.removeLayer(highlightRef.current)
      highlightRef.current = null
    }
    if (!focus) return
    const color = colorOf(focus)
    const icon = L.divIcon({
      className: "",
      iconSize: [0, 0],
      iconAnchor: [0, 0],
      html:
        `<div class="map-pulse" style="color:${color}">` +
        `<span class="map-pulse__ring"></span>` +
        `<span class="map-pulse__dot" style="background:${color}"></span>` +
        `</div>`,
    })
    highlightRef.current = L.marker([focus.lat, focus.lng], {
      icon,
      interactive: false,
      keyboard: false,
      zIndexOffset: 1000,
    }).addTo(map)
    map.setView([focus.lat, focus.lng], Math.max(map.getZoom(), 13), { animate: true })
  }, [focus])

  // radius circle for the "Nearby" view
  useEffect(() => {
    const map = mapRef.current
    const L = LRef.current
    if (!map || !L) return
    if (circleRef.current) {
      map.removeLayer(circleRef.current)
      circleRef.current = null
    }
    if (!circle) return
    const c = L.circle([circle.lat, circle.lng], {
      radius: circle.radiusKm * 1000,
      color: "#2563eb",
      weight: 2,
      opacity: 0.9,
      fillColor: "#3b82f6",
      fillOpacity: 0.08,
      interactive: false,
    }).addTo(map)
    circleRef.current = c
    map.fitBounds(c.getBounds(), { padding: [30, 30] })
  }, [circle])

  return <div ref={elRef} className="h-full w-full" />
}

"use client"

import { useEffect, useRef } from "react"
import type { GeoPoint } from "@/lib/api/geo"
import { colorOf, catOf } from "@/lib/map-filters"
import "leaflet/dist/leaflet.css"

// Telangana center
const CENTER: [number, number] = [17.9, 79.3]
const ZOOM = 7

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string)

function popupHtml(p: GeoPoint): string {
  const row = (k: string, v: string) =>
    v && v !== "—" ? `<div style="display:flex;gap:6px"><span style="opacity:.6;min-width:74px">${k}</span><span>${esc(v)}</span></div>` : ""
  const inv = p.investLakhs ? (p.investLakhs >= 100 ? `₹${(p.investLakhs / 100).toFixed(2)} Cr` : `₹${p.investLakhs} L`) : ""
  return `<div style="font:13px system-ui;min-width:210px;max-width:260px">
    <div style="font-weight:600;margin-bottom:4px;line-height:1.25">${esc(p.name)}</div>
    <div style="display:inline-block;font-size:11px;padding:1px 7px;border-radius:999px;color:#fff;background:${colorOf(
      p,
    )};margin-bottom:6px">${esc(catOf(p))}</div>
    <div style="display:flex;flex-direction:column;gap:2px">
      ${row("District", p.district)}
      ${row("Mandal", p.mandal)}
      ${row("Sector", p.sector)}
      ${row("Investment", inv)}
      ${row("Status", p.status)}
      ${row("Entrepreneur", p.entrepreneur)}
      ${row("Product", p.product)}
    </div>
  </div>`
}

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
  const clusterRef = useRef<any>(null)
  const canvasRef = useRef<any>(null)
  const LRef = useRef<any>(null)
  const selRef = useRef(onSelect)
  selRef.current = onSelect

  // init once
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const L = (await import("leaflet")).default
      await import("leaflet.markercluster")
      if (cancelled || !elRef.current || mapRef.current) return
      LRef.current = L
      const map = L.map(elRef.current, { center: CENTER, zoom: ZOOM, zoomControl: true, preferCanvas: true })
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map)
      canvasRef.current = L.canvas({ padding: 0.5 })
      const cluster = (L as any).markerClusterGroup({
        chunkedLoading: true,
        maxClusterRadius: 50,
        showCoverageOnHover: false,
        iconCreateFunction: (c: any) => {
          const n = c.getChildCount()
          const size = n < 100 ? 34 : n < 1000 ? 42 : 50
          return L.divIcon({
            html: `<div style="display:grid;place-items:center;width:${size}px;height:${size}px;border-radius:50%;background:rgba(59,91,219,.85);color:#fff;font:600 12px system-ui;border:3px solid rgba(255,255,255,.85);box-shadow:0 1px 4px rgba(0,0,0,.3)">${
              n >= 1000 ? (n / 1000).toFixed(1) + "k" : n
            }</div>`,
            className: "",
            iconSize: [size, size],
          })
        },
      })
      cluster.addTo(map)
      clusterRef.current = cluster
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
    const cluster = clusterRef.current
    if (!L || !cluster) return
    cluster.clearLayers()
    const markers: any[] = []
    for (const p of points) {
      const m = L.circleMarker([p.lat, p.lng], {
        renderer: canvasRef.current,
        radius: 5,
        weight: 1,
        color: "#fff",
        fillColor: colorOf(p),
        fillOpacity: 0.9,
      })
      m.on("click", () => {
        if (selRef.current) selRef.current(p)
        else m.bindPopup(popupHtml(p)).openPopup()
      })
      markers.push(m)
    }
    cluster.addLayers(markers)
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

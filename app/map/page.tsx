"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import dynamic from "next/dynamic"
import { MapPin, Table2, Copy, Loader2, RefreshCw, Database } from "lucide-react"
import { loadGeoPoints, type GeoPoint, type LoadMeta } from "@/lib/api/geo"
import { clearCache } from "@/lib/geo-cache"
import { FilterRail } from "@/components/map/filter-rail"
import { DetailPanel } from "@/components/map/detail-panel"
import { emptyFilters, matches, loanOf, type MapFilters, CATEGORY_COLOR } from "@/lib/map-filters"

const MsmeMap = dynamic(() => import("@/components/map/msme-map").then((m) => m.MsmeMap), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted-foreground">Loading map…</div>,
})

const LEGEND = [
  { label: "Micro", hint: "< ₹2.5 Cr", color: CATEGORY_COLOR.MICRO },
  { label: "Small", hint: "₹2.5 – 25 Cr", color: CATEGORY_COLOR.SMALL },
  { label: "Medium", hint: "₹25 – 125 Cr", color: CATEGORY_COLOR.MEDIUM },
  { label: "Unclassified", hint: "No data", color: CATEGORY_COLOR.UNCLASSIFIED },
]

export default function MapPage() {
  const [points, setPoints] = useState<GeoPoint[]>([])
  const [meta, setMeta] = useState<LoadMeta>({ total: 0, loaded: 0, done: false })
  const [filters, setFilters] = useState<MapFilters>(emptyFilters)
  const [selected, setSelected] = useState<GeoPoint | null>(null)
  const [nearbyRadius, setNearbyRadius] = useState<number | null>(null)
  const ctrlRef = useRef<AbortController | null>(null)

  const load = useCallback((force = false) => {
    ctrlRef.current?.abort()
    const ctrl = new AbortController()
    ctrlRef.current = ctrl
    setPoints([])
    setMeta({ total: 0, loaded: 0, done: false })
    let buf: GeoPoint[] = []
    let raf = 0
    const flush = () => {
      raf = 0
      if (buf.length) {
        const add = buf
        buf = []
        setPoints((prev) => prev.concat(add))
      }
    }
    loadGeoPoints({
      maxPoints: 80000, // cover the full geocoded set (~74.7k)
      // smaller pages + lower concurrency: the upstream is slow and drops
      // connections when hit with 6 parallel large requests, which lost a
      // whole page per run. Easing off trades a little speed for completeness.
      size: 500,
      concurrency: 4,
      force,
      signal: ctrl.signal,
      onBatch: (pts, m) => {
        setMeta(m)
        if (pts.length) {
          if (m.fromCache) {
            // whole set at once — set directly, skip rAF batching
            setPoints(pts)
          } else {
            buf = buf.concat(pts)
            if (!raf) raf = requestAnimationFrame(flush)
          }
        }
      },
    }).catch(() => {})
  }, [])

  // progressive load once (served from cache if fresh)
  useEffect(() => {
    load()
    return () => ctrlRef.current?.abort()
  }, [load])

  // option lists derived from loaded data
  const { sectors, socials, sources, loans } = useMemo(() => {
    const s = new Set<string>()
    const so = new Set<string>()
    const ds = new Set<string>()
    const ln = new Set<string>()
    for (const p of points) {
      if (p.sector) s.add(p.sector)
      if (p.social) so.add(p.social)
      if (p.dataSource) ds.add(p.dataSource)
      const l = loanOf(p)
      if (l) ln.add(l)
    }
    return {
      sectors: [...s].sort(),
      socials: [...so].sort(),
      sources: [...ds].sort(),
      loans: [...ln].sort(),
    }
  }, [points])

  // debounced filtered set (filters apply instantly over loaded points)
  const [filtered, setFiltered] = useState<GeoPoint[]>([])
  const tRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    if (tRef.current) clearTimeout(tRef.current)
    tRef.current = setTimeout(() => {
      setFiltered(points.filter((p) => matches(p, filters)))
    }, 120)
    return () => {
      if (tRef.current) clearTimeout(tRef.current)
    }
  }, [points, filters])

  const anyFilter =
    filters.invest.size ||
    filters.district.size ||
    filters.sector.size ||
    filters.q ||
    filters.product ||
    filters.rawMaterial ||
    filters.women !== "all" ||
    filters.exportUnit !== "all" ||
    filters.industrialPark !== "all" ||
    filters.category.size ||
    filters.status.size ||
    filters.pollution.size ||
    filters.social.size ||
    filters.loan.size ||
    filters.dataSource.size

  const shown = anyFilter ? filtered.length : points.length

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* top bar */}
      <header className="z-20 flex h-14 shrink-0 items-center gap-3 border-b bg-card px-4">
        <div className="flex items-center gap-2 font-semibold">
          <div className="grid size-8 place-items-center rounded-lg bg-primary/15">
            <MapPin className="size-4 text-primary" />
          </div>
          <span className="text-sm">CoI MSME GIS — Telangana</span>
        </div>
        <nav className="ml-4 hidden items-center gap-1 md:flex">
          <TopLink href="/map" active icon={MapPin}>
            Map
          </TopLink>
          <TopLink href="/msme" icon={Table2}>
            All MSMEs
          </TopLink>
          <TopLink href="/duplicates" icon={Copy}>
            Duplicates
          </TopLink>
        </nav>
        <div className="ml-auto flex items-center gap-3">
          {!meta.done ? (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Loader2 className="size-3.5 animate-spin" /> loading…
            </span>
          ) : meta.fromCache ? (
            <span className="flex items-center gap-1 text-xs text-muted-foreground" title="Served from local cache">
              <Database className="size-3.5" /> cached
            </span>
          ) : null}
          <button
            onClick={async () => {
              await clearCache()
              load(true)
            }}
            disabled={!meta.done}
            title="Refresh from server"
            className="rounded-md border p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-40"
          >
            <RefreshCw className={"size-4 " + (!meta.done ? "animate-spin" : "")} />
          </button>
          <div className="rounded-lg border bg-background px-3 py-1.5 text-sm">
            <span className="text-muted-foreground">Showing </span>
            <span className="font-semibold tabular-nums">{shown.toLocaleString()}</span>
            {meta.total > 0 && <span className="text-muted-foreground"> / {meta.total.toLocaleString()}</span>}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <FilterRail
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(emptyFilters())}
          sectors={sectors}
          socials={socials}
          sources={sources}
          loans={loans}
        />
        <div className="relative min-w-0 flex-1">
          <MsmeMap
            points={anyFilter ? filtered : points}
            onSelect={setSelected}
            focus={selected}
            circle={selected && nearbyRadius != null ? { lat: selected.lat, lng: selected.lng, radiusKm: nearbyRadius } : null}
          />
          <DetailPanel
            point={selected}
            points={points}
            onClose={() => {
              setSelected(null)
              setNearbyRadius(null)
            }}
            onSelect={setSelected}
            radiusKm={nearbyRadius}
            onRadiusChange={setNearbyRadius}
          />
          {/* legend */}
          <div className="absolute bottom-4 left-4 z-[1000] rounded-lg border bg-card/95 p-3 shadow-lg backdrop-blur">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Map Marker Legend</div>
            <div className="space-y-1">
              {LEGEND.map((l) => (
                <div key={l.label} className="flex items-center gap-2 text-xs">
                  <span className="size-2.5 rounded-full" style={{ background: l.color }} />
                  <span className="font-medium">{l.label}</span>
                  <span className="text-muted-foreground">{l.hint}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function TopLink({
  href,
  active,
  icon: Icon,
  children,
}: {
  href: string
  active?: boolean
  icon: any
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={
        "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors " +
        (active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50")
      }
    >
      <Icon className="size-4" />
      {children}
    </Link>
  )
}

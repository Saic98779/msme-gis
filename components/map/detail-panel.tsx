"use client"

import { useEffect, useMemo, useState } from "react"
import { X, MapPin, Phone, Factory, User, Package, ExternalLink, Search, Building2, Navigation } from "lucide-react"
import Link from "next/link"
import type { GeoPoint } from "@/lib/api/geo"
import { colorOf, catOf, distanceKm, NEARBY_RADII } from "@/lib/map-filters"
import { cn } from "@/lib/utils"

function invFmt(l: number) {
  if (!l) return "—"
  return l >= 100 ? `₹${(l / 100).toFixed(2)} Cr` : `₹${l} L`
}
const yn = (v: boolean | null) => (v === true ? "Yes" : v === false ? "No" : "—")
const dash = (v: string) => (v && v !== "—" ? v : "—")
const fmtDist = (km: number) => (km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`)

const LIST_CAP = 500 // avoid rendering tens of thousands of DOM rows

type Tab = "unit" | "district" | "nearby"

export function DetailPanel({
  point,
  points,
  onClose,
  onSelect,
  radiusKm,
  onRadiusChange,
}: {
  point: GeoPoint | null
  points: GeoPoint[]
  onClose: () => void
  onSelect: (p: GeoPoint) => void
  radiusKm: number | null
  onRadiusChange: (km: number | null) => void
}) {
  const [tab, setTab] = useState<Tab>("unit")
  const [dq, setDq] = useState("")

  // reset to the Unit tab + clear the radius whenever a different unit is picked
  useEffect(() => {
    setTab("unit")
    setDq("")
    onRadiusChange(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point?.id])

  // all units in the selected unit's district
  const districtPoints = useMemo(() => {
    if (!point) return []
    return points.filter((p) => p.district === point.district)
  }, [points, point])

  const districtFiltered = useMemo(() => {
    const q = dq.trim().toLowerCase()
    if (!q) return districtPoints
    return districtPoints.filter((p) => `${p.name} ${p.product} ${p.mandal} ${p.sector}`.toLowerCase().includes(q))
  }, [districtPoints, dq])

  // units within the chosen radius of the selected unit, nearest first
  const nearby = useMemo(() => {
    if (!point || radiusKm == null) return []
    const out: { p: GeoPoint; d: number }[] = []
    for (const p of points) {
      if (p === point) continue
      const d = distanceKm(point.lat, point.lng, p.lat, p.lng)
      if (d <= radiusKm) out.push({ p, d })
    }
    out.sort((a, b) => a.d - b.d)
    return out
  }, [points, point, radiusKm])

  if (!point) return null
  const p = point

  const switchTab = (t: Tab) => {
    setTab(t)
    if (t === "nearby") {
      if (radiusKm == null) onRadiusChange(10)
    } else {
      onRadiusChange(null)
    }
  }

  return (
    <div className="absolute right-0 top-0 z-[1100] flex h-full w-96 max-w-[88vw] flex-col border-l bg-card shadow-2xl">
      {/* header */}
      <div className="flex items-start gap-2 border-b p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            <MapPin className="size-3" /> {dash(p.district)}
          </div>
          <h2 className="mt-1 truncate text-sm font-semibold leading-snug">{dash(p.name)}</h2>
        </div>
        <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>

      {/* tabs */}
      <div className="flex shrink-0 border-b text-xs">
        <TabBtn active={tab === "unit"} onClick={() => switchTab("unit")} icon={Building2} label="Unit" />
        <TabBtn active={tab === "district"} onClick={() => switchTab("district")} icon={Factory} label="District" count={districtPoints.length} />
        <TabBtn active={tab === "nearby"} onClick={() => switchTab("nearby")} icon={Navigation} label="Nearby" count={radiusKm != null ? nearby.length : undefined} />
      </div>

      {/* body */}
      {tab === "unit" && <UnitTab p={p} />}

      {tab === "district" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-b p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                value={dq}
                onChange={(e) => setDq(e.target.value)}
                placeholder="Search district MSMEs…"
                className="w-full rounded-md border bg-background py-1.5 pl-8 pr-2 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>
          <UnitList items={districtFiltered.map((p) => ({ p }))} total={districtFiltered.length} selectedId={p.id} onSelect={onSelect} />
        </div>
      )}

      {tab === "nearby" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-b p-3">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Search radius</div>
            <div className="flex gap-1">
              {NEARBY_RADII.map((r) => (
                <button
                  key={r}
                  onClick={() => onRadiusChange(r)}
                  className={cn(
                    "flex-1 rounded-md border px-1 py-1 text-[11px] transition-colors",
                    radiusKm === r ? "border-primary bg-primary/15 text-foreground" : "text-muted-foreground hover:bg-accent",
                  )}
                >
                  {r} km
                </button>
              ))}
            </div>
          </div>
          <UnitList items={nearby} total={nearby.length} selectedId={p.id} onSelect={onSelect} showDist />
        </div>
      )}
    </div>
  )
}

function TabBtn({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean
  onClick: () => void
  icon: any
  label: string
  count?: number
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 border-b-2 px-2 py-2.5 transition-colors",
        active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon className="size-3.5" />
      <span className="font-medium">{label}</span>
      {count != null && (
        <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] tabular-nums text-muted-foreground">{count.toLocaleString()}</span>
      )}
    </button>
  )
}

function UnitList({
  items,
  total,
  selectedId,
  onSelect,
  showDist,
}: {
  items: { p: GeoPoint; d?: number }[]
  total: number
  selectedId: string
  onSelect: (p: GeoPoint) => void
  showDist?: boolean
}) {
  const shown = items.slice(0, LIST_CAP)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {total === 0 ? (
        <div className="grid h-full place-items-center p-6 text-center text-xs text-muted-foreground">No MSMEs found.</div>
      ) : (
        <>
          {shown.map(({ p, d }, i) => (
            <button
              key={p.id || i}
              onClick={() => onSelect(p)}
              className={cn(
                "flex w-full items-start gap-2 border-b px-3 py-2 text-left transition-colors hover:bg-accent/60",
                p.id === selectedId && "bg-accent",
              )}
            >
              <span className="mt-1 size-2 shrink-0 rounded-full" style={{ background: colorOf(p) }} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium">{dash(p.name)}</span>
                  <span className="shrink-0 text-[10px] font-medium uppercase text-muted-foreground">{catOf(p)}</span>
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="truncate">{dash(p.product) !== "—" ? p.product : dash(p.sector)}{p.mandal ? ` · ${p.mandal}` : ""}</span>
                  {showDist && d != null && <span className="shrink-0 tabular-nums">{fmtDist(d)}</span>}
                </span>
              </span>
            </button>
          ))}
          {total > LIST_CAP && (
            <div className="p-3 text-center text-[11px] text-muted-foreground">
              Showing first {LIST_CAP.toLocaleString()} of {total.toLocaleString()} — refine the search to narrow.
            </div>
          )}
        </>
      )}
    </div>
  )
}

function UnitTab({ p }: { p: GeoPoint }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="space-y-4 p-4 text-sm">
        <div>
          <span
            className="mb-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
            style={{ background: colorOf(p) }}
          >
            {catOf(p)}
          </span>
          <p className="text-xs text-muted-foreground">{dash(p.entrepreneur)}</p>
        </div>

        <Group icon={MapPin} title="Location">
          <Row k="District" v={dash(p.district)} />
          <Row k="Mandal" v={dash(p.mandal)} />
          <Row k="Coordinates" v={`${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`} />
        </Group>

        <Group icon={Factory} title="Enterprise">
          <Row k="Sector" v={dash(p.sector)} />
          <Row k="Investment" v={invFmt(p.investLakhs)} />
          <Row k="Status" v={dash(p.status)} />
          <Row k="Pollution" v={dash(p.pollution)} />
          <Row k="Industrial park" v={dash(p.industrialPark)} />
          {p.parkName && <Row k="Park name" v={dash(p.parkName)} />}
          <Row k="Data source" v={dash(p.dataSource)} />
        </Group>

        <Group icon={User} title="Profile">
          <Row k="Social category" v={dash(p.social)} />
          <Row k="Women-led" v={yn(p.women)} />
          <Row k="Export unit" v={yn(p.exportUnit)} />
          <Row k="Loan scheme" v={dash(p.loan)} />
        </Group>

        {(p.product || p.rawMaterial) && (
          <Group icon={Package} title="Products">
            <Row k="Product" v={dash(p.product)} />
            <Row k="Raw material" v={dash(p.rawMaterial)} />
          </Group>
        )}

        {p.mobile && (
          <Group icon={Phone} title="Contact">
            <Row k="Mobile" v={dash(p.mobile)} />
          </Group>
        )}

        <Link
          href={`/msme?unitName=${encodeURIComponent(p.name)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-1.5 rounded-md bg-primary px-3 py-2 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <ExternalLink className="size-3.5" /> Open in records
        </Link>
      </div>
    </div>
  )
}

function Group({ icon: Icon, title, children }: { icon: any; title: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3.5" />
        {title}
      </div>
      <div className="space-y-1 rounded-lg border bg-muted/30 p-2.5">{children}</div>
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex gap-3 text-xs">
      <span className="min-w-[88px] shrink-0 text-muted-foreground">{k}</span>
      <span className="break-words font-medium">{v}</span>
    </div>
  )
}

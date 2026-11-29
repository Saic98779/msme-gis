"use client"

import { X, MapPin, Phone, Factory, User, Package, Leaf, ExternalLink } from "lucide-react"
import Link from "next/link"
import type { GeoPoint } from "@/lib/api/geo"
import { colorOf, catOf } from "@/lib/map-filters"

function invFmt(l: number) {
  if (!l) return "—"
  return l >= 100 ? `₹${(l / 100).toFixed(2)} Cr` : `₹${l} L`
}
const yn = (v: boolean | null) => (v === true ? "Yes" : v === false ? "No" : "—")
const dash = (v: string) => (v && v !== "—" ? v : "—")

export function DetailPanel({ point, onClose }: { point: GeoPoint | null; onClose: () => void }) {
  if (!point) return null
  const p = point
  return (
    <div className="absolute right-0 top-0 z-[1100] flex h-full w-80 max-w-[85vw] flex-col border-l bg-card shadow-2xl">
      <div className="flex items-start gap-2 border-b p-4">
        <div className="min-w-0 flex-1">
          <span
            className="mb-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium text-white"
            style={{ background: colorOf(p) }}
          >
            {catOf(p)}
          </span>
          <h2 className="text-sm font-semibold leading-snug">{dash(p.name)}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{dash(p.entrepreneur)}</p>
        </div>
        <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-foreground">
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 text-sm">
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
      </div>

      <div className="border-t p-3">
        <Link
          href={`/msme?unitName=${encodeURIComponent(p.name)}`}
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

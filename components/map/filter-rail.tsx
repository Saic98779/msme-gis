"use client"

import { RotateCcw, SlidersHorizontal, Search, X } from "lucide-react"
import {
  type MapFilters,
  INVEST_BUCKETS,
  CATEGORIES,
  POLLUTION,
  STATUSES,
  DISTRICTS,
} from "@/lib/map-filters"
import { cn } from "@/lib/utils"

interface Props {
  filters: MapFilters
  onChange: (f: MapFilters) => void
  onReset: () => void
  sectors: string[]
  socials: string[]
  sources: string[]
  loans: string[]
}

export function FilterRail({ filters, onChange, onReset, sectors, socials, sources, loans = [] }: Props) {
  const set = (patch: Partial<MapFilters>) => onChange({ ...filters, ...patch })
  const toggle = (key: keyof MapFilters, v: string) => {
    const cur = new Set(filters[key] as Set<string>)
    cur.has(v) ? cur.delete(v) : cur.add(v)
    set({ [key]: cur } as Partial<MapFilters>)
  }

  return (
    <div className="flex h-full w-72 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex items-center justify-between gap-2 border-b border-sidebar-border px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="grid size-8 place-items-center rounded-lg bg-sidebar-primary/20">
            <SlidersHorizontal className="size-4 text-sidebar-primary" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">Map Filters</div>
            <div className="text-[10px] text-sidebar-muted">Telangana MSME Data</div>
          </div>
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 rounded-md bg-destructive/15 px-2 py-1 text-xs text-destructive-foreground/90 transition-colors hover:bg-destructive/25"
        >
          <RotateCcw className="size-3" /> Reset
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        {/* 1. Global search (unit / entrepreneur) */}
        <Section title="Search">
          <SearchInput
            value={filters.q}
            onChange={(v) => set({ q: v })}
            placeholder="Unit name / entrepreneur"
          />
        </Section>

        {/* 2. Investment range */}
        <Section title="Investment Range">
          <button
            onClick={() => set({ invest: new Set() })}
            className={cn(
              "mb-2 w-full rounded-md border px-2 py-1.5 text-xs transition-colors",
              filters.invest.size === 0
                ? "border-sidebar-primary bg-sidebar-primary/20 text-sidebar-foreground"
                : "border-sidebar-border text-sidebar-muted hover:bg-sidebar-accent/50",
            )}
          >
            Show All Levels
          </button>
          <div className="grid grid-cols-3 gap-1.5">
            {INVEST_BUCKETS.map((b) => (
              <Chip key={b.key} active={filters.invest.has(b.key)} onClick={() => toggle("invest", b.key)}>
                {b.label}
              </Chip>
            ))}
          </div>
        </Section>

        {/* 3. Districts */}
        <Section title="District" badge={filters.district.size ? `${filters.district.size} selected` : `${DISTRICTS.length} districts`}>
          <MultiSelect
            selected={filters.district}
            onToggle={(v) => toggle("district", v)}
            onClear={() => set({ district: new Set() })}
            placeholder="All Districts"
            options={DISTRICTS}
          />
        </Section>

        {/* 4. Sectors */}
        <Section title="Industrial Sector" badge={filters.sector.size ? `${filters.sector.size} selected` : `${sectors.length} total`}>
          <MultiSelect
            selected={filters.sector}
            onToggle={(v) => toggle("sector", v)}
            onClear={() => set({ sector: new Set() })}
            placeholder="All Sectors"
            options={sectors}
          />
        </Section>

        {/* 5. MSME classification */}
        <Section title="MSME Classification">
          <ChipWrap>
            {CATEGORIES.map((c) => (
              <Chip key={c} active={filters.category.has(c)} onClick={() => toggle("category", c)}>
                {cap(c)}
              </Chip>
            ))}
          </ChipWrap>
        </Section>

        {/* 6. Women entrepreneur */}
        <Section title="Women Entrepreneur">
          <Segmented
            value={filters.women}
            onChange={(v) => set({ women: v as MapFilters["women"] })}
            options={[
              { key: "all", label: "All" },
              { key: "yes", label: "Yes" },
              { key: "no", label: "No" },
            ]}
          />
        </Section>

        {/* 7. Social category */}
        {socials.length > 0 && (
          <Section title="Social Category">
            <ChipWrap>
              {socials.map((s) => (
                <Chip key={s} active={filters.social.has(s)} onClick={() => toggle("social", s)}>
                  {s}
                </Chip>
              ))}
            </ChipWrap>
          </Section>
        )}

        {/* 8. Export unit */}
        <Section title="Export Unit">
          <Segmented
            value={filters.exportUnit}
            onChange={(v) => set({ exportUnit: v as MapFilters["exportUnit"] })}
            options={[
              { key: "all", label: "All" },
              { key: "yes", label: "Yes" },
              { key: "no", label: "No" },
            ]}
          />
        </Section>

        {/* 9. Industrial park / estate */}
        <Section title="Industrial Park / Estate">
          <Segmented
            value={filters.industrialPark}
            onChange={(v) => set({ industrialPark: v as MapFilters["industrialPark"] })}
            options={[
              { key: "all", label: "All" },
              { key: "in", label: "In Estate" },
              { key: "out", label: "Outside" },
            ]}
          />
        </Section>

        {/* 10. Pollution category */}
        <Section title="Pollution Category">
          <ChipWrap>
            {POLLUTION.map((p) => (
              <Chip key={p} active={filters.pollution.has(p)} onClick={() => toggle("pollution", p)}>
                {p}
              </Chip>
            ))}
          </ChipWrap>
        </Section>

        {/* 11. Loan scheme */}
        {loans.length > 0 && (
          <Section title="Loan Scheme" badge={filters.loan.size ? `${filters.loan.size} selected` : `${loans.length} total`}>
            <MultiSelect
              selected={filters.loan}
              onToggle={(v) => toggle("loan", v)}
              onClear={() => set({ loan: new Set() })}
              placeholder="All Loan Schemes"
              options={loans}
              format={(s) => s}
            />
          </Section>
        )}

        {/* 12. Operating status */}
        <Section title="Operating Status">
          <ChipWrap>
            {STATUSES.map((s) => (
              <Chip key={s.key} active={filters.status.has(s.key)} onClick={() => toggle("status", s.key)}>
                {s.label}
              </Chip>
            ))}
          </ChipWrap>
        </Section>

        {/* 13. Data sources */}
        {sources.length > 0 && (
          <Section title="Data Source">
            <ChipWrap>
              {sources.map((s) => (
                <Chip key={s} active={filters.dataSource.has(s)} onClick={() => toggle("dataSource", s)}>
                  {s}
                </Chip>
              ))}
            </ChipWrap>
          </Section>
        )}

        {/* dedicated product + raw-material searches */}
        <Section title="Product Name">
          <SearchInput
            value={filters.product}
            onChange={(v) => set({ product: v })}
            placeholder="e.g. Rice, Bricks, Granite…"
          />
        </Section>

        <Section title="Raw Material">
          <SearchInput
            value={filters.rawMaterial}
            onChange={(v) => set({ rawMaterial: v })}
            placeholder="e.g. Paddy, Iron, Cotton…"
          />
        </Section>
      </div>
    </div>
  )
}

function Section({ title, badge, children }: { title: string; badge?: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-sidebar-muted">{title}</span>
        {badge && <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[10px] text-sidebar-muted">{badge}</span>}
      </div>
      {children}
    </div>
  )
}

function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="relative">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-sidebar-muted" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-md border border-sidebar-border bg-sidebar-accent/40 py-1.5 pl-8 pr-2 text-xs outline-none placeholder:text-sidebar-muted focus:border-sidebar-primary"
      />
    </div>
  )
}

function ChipWrap({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-1.5">{children}</div>
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "rounded-md border px-2 py-1.5 text-center text-[11px] transition-colors",
        active
          ? "border-sidebar-primary bg-sidebar-primary/20 text-sidebar-foreground"
          : "border-sidebar-border text-sidebar-muted hover:bg-sidebar-accent/50",
      )}
    >
      {children}
    </button>
  )
}

function Segmented({
  value,
  onChange,
  options,
}: {
  value: string
  onChange: (v: string) => void
  options: { key: string; label: string }[]
}) {
  return (
    <div className="flex gap-1 rounded-md border border-sidebar-border p-1">
      {options.map((o) => (
        <button
          key={o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "flex-1 rounded px-2 py-1 text-xs transition-colors",
            value === o.key ? "bg-sidebar-primary/25 text-sidebar-foreground" : "text-sidebar-muted hover:bg-sidebar-accent/50",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function MultiSelect({
  selected,
  onToggle,
  onClear,
  placeholder,
  options,
  format = cap,
}: {
  selected: Set<string>
  onToggle: (v: string) => void
  onClear: () => void
  placeholder: string
  options: string[]
  format?: (s: string) => string
}) {
  return (
    <div className="space-y-1.5">
      <select
        value=""
        onChange={(e) => {
          if (e.target.value) onToggle(e.target.value)
        }}
        className="w-full rounded-md border border-sidebar-border bg-sidebar-accent/40 px-2 py-1.5 text-xs outline-none focus:border-sidebar-primary"
      >
        <option value="">{selected.size ? "Add another…" : placeholder}</option>
        {options
          .filter((o) => !selected.has(o))
          .map((o) => (
            <option key={o} value={o}>
              {format(o)}
            </option>
          ))}
      </select>
      {selected.size > 0 && (
        <div className="flex flex-wrap gap-1">
          {[...selected].map((v) => (
            <button
              key={v}
              onClick={() => onToggle(v)}
              className="flex items-center gap-1 rounded bg-sidebar-primary/20 px-1.5 py-0.5 text-[11px] text-sidebar-foreground transition-colors hover:bg-sidebar-primary/30"
            >
              {format(v)}
              <X className="size-3 opacity-70" />
            </button>
          ))}
          {selected.size > 1 && (
            <button onClick={onClear} className="px-1.5 py-0.5 text-[11px] text-sidebar-muted hover:text-sidebar-foreground">
              clear
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : s)

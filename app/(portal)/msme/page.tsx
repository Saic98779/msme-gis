"use client"

import { useMemo, useState } from "react"
import { AlertCircle, ChevronLeft, ChevronRight, Copy, Eye, Search, X } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Input, Card, Skeleton, Badge } from "@/components/ui/primitives"
import { StatusBadge } from "@/components/status-badge"
import { MsmeDetailSheet } from "@/components/msme-detail-sheet"
import { useMsmeSearch } from "@/hooks/use-msme"
import { displayValue } from "@/lib/field-schema"
import type { EnterpriseSearchRequest, MsmeUnit } from "@/lib/types"

const PAGE_SIZE = 20

export default function MsmePage() {
  const [unitName, setUnitName] = useState("")
  const [mobile, setMobile] = useState("")
  const [district, setDistrict] = useState("")
  const [page, setPage] = useState(1)
  const [openUnit, setOpenUnit] = useState<MsmeUnit | null>(null)
  const [applied, setApplied] = useState<EnterpriseSearchRequest>({ page: 1, size: PAGE_SIZE })

  const req = useMemo<EnterpriseSearchRequest>(() => ({ ...applied, page, size: PAGE_SIZE }), [applied, page])
  const { data, isLoading, isError, error, isFetching } = useMsmeSearch(req)

  function applyFilters(e?: React.FormEvent) {
    e?.preventDefault()
    setPage(1)
    setApplied({
      unitName: unitName.trim() || undefined,
      mobileNumber: mobile.trim() || undefined,
      district: district.trim() || undefined,
      page: 1,
      size: PAGE_SIZE,
    })
  }

  function clearFilters() {
    setUnitName("")
    setMobile("")
    setDistrict("")
    setPage(1)
    setApplied({ page: 1, size: PAGE_SIZE })
  }

  const rows = data?.content ?? []
  const total = data?.totalElements ?? 0
  const totalPages = data?.totalPages ?? 1
  const hasFilters = !!(applied.unitName || applied.mobileNumber || applied.district)

  return (
    <div className="mx-auto max-w-[1400px] space-y-4 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">All MSMEs</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? "Loading…" : `${total.toLocaleString("en-IN")} enterprise records`}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/duplicates">
            <Copy className="size-4" /> Review duplicates
          </Link>
        </Button>
      </header>

      <Card className="p-3">
        <form onSubmit={applyFilters} className="flex flex-wrap items-end gap-2">
          <Field label="Unit name">
            <Input value={unitName} onChange={(e) => setUnitName(e.target.value)} placeholder="e.g. Dairy Farm" />
          </Field>
          <Field label="Mobile">
            <Input value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="10-digit" />
          </Field>
          <Field label="District">
            <Input value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. HYDERABAD" />
          </Field>
          <Button type="submit" size="sm">
            <Search className="size-4" /> Search
          </Button>
          {hasFilters && (
            <Button type="button" size="sm" variant="ghost" onClick={clearFilters}>
              <X className="size-4" /> Clear
            </Button>
          )}
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <Th>Unit Name</Th>
                <Th>Entrepreneur</Th>
                <Th>District / Mandal</Th>
                <Th>Mobile</Th>
                <Th>Sector</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b">
                    {Array.from({ length: 7 }).map((__, j) => (
                      <td key={j} className="px-3 py-3">
                        <Skeleton className="h-4 w-full max-w-[120px]" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : isError ? (
                <tr>
                  <td colSpan={7} className="px-3 py-10">
                    <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
                      <AlertCircle className="size-5 text-destructive" />
                      {error instanceof Error ? error.message : "Could not load enterprises."}
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-3 py-12 text-center text-sm text-muted-foreground">
                    No records found{hasFilters ? " for these filters." : "."}
                  </td>
                </tr>
              ) : (
                rows.map((u: MsmeUnit, i) => (
                  <tr
                    key={(u.id as string) || u.identifierNumber || i}
                    className="group cursor-pointer border-b transition-colors hover:bg-accent/40"
                    onClick={() => setOpenUnit(u)}
                  >
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2 font-medium">
                        <span className="truncate max-w-[220px]">{displayValue(u.masterUnitName)}</span>
                        {u.isDuplicate || u.unitNameDuplicate ? <Badge tone="danger">dup</Badge> : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-muted-foreground">{displayValue(u.masterNameOfEnterprenuer)}</td>
                    <td className="px-3 py-2.5">
                      <div className="truncate">{displayValue(u.masterDistrict)}</div>
                      <div className="text-xs text-muted-foreground">{displayValue(u.masterMandal)}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums">{displayValue(u.masterMobile)}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{displayValue(u.masterSector)}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={u.cataloguePresentStatus || u.catalogueUnitStatus} />
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="opacity-0 group-hover:opacity-100"
                        onClick={(e) => {
                          e.stopPropagation()
                          setOpenUnit(u)
                        }}
                      >
                        <Eye className="size-4" /> View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t px-3 py-2 text-sm">
          <span className="text-muted-foreground">
            Page {page} of {Math.max(1, totalPages)}
            {isFetching && !isLoading ? " · updating…" : ""}
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="size-4" /> Prev
            </Button>
            <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      <MsmeDetailSheet unit={openUnit} onClose={() => setOpenUnit(null)} />
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-[150px] flex-1 flex-col gap-1">
      <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}

function Th({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <th className={`whitespace-nowrap px-3 py-2.5 font-medium ${className}`}>{children}</th>
}

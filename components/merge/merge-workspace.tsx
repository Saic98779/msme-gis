"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Crown,
  Loader2,
  Merge,
  Pencil,
  ShieldAlert,
  Sparkles,
  Undo2,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input, Card, Badge } from "@/components/ui/primitives"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { ConfidencePill } from "@/components/status-badge"
import { FIELD_GROUPS, displayValue } from "@/lib/field-schema"
import { buildRows, composeMerged, defaultSelection, mergeStats, type MergeSelection } from "@/lib/merge"
import { composeAddress, parseAddress } from "@/lib/api/address"
import { unitId } from "@/lib/api/msme"
import { useCommitMerge } from "@/hooks/use-msme"
import { cn, norm } from "@/lib/utils"
import type { DuplicateGroup, MsmeUnit } from "@/lib/types"
import { useRouter } from "next/navigation"

const COLORS = [
  "var(--chart-a)",
  "var(--chart-b)",
  "var(--chart-c)",
  "var(--chart-d)",
  "var(--chart-e)",
]

export function MergeWorkspace({ group }: { group: DuplicateGroup }) {
  const router = useRouter()
  const candidates = useMemo(() => group.candidates.map((c) => c.unit), [group])
  const ids = candidates.map(unitId)
  const commit = useCommitMerge()

  const [masterId, setMasterId] = useState<number>(ids[0])
  const [sel, setSel] = useState<MergeSelection>(() => defaultSelection(candidates, ids[0]))
  const [onlyConflicts, setOnlyConflicts] = useState(true)
  const [confirm, setConfirm] = useState(false)

  const rows = useMemo(() => buildRows(candidates), [candidates])
  const rowByKey = useMemo(() => new Map(rows.map((r) => [String(r.field.key), r])), [rows])
  const merged = useMemo(() => composeMerged(candidates, masterId, sel), [candidates, masterId, sel])
  const stats = useMemo(() => mergeStats(candidates, sel), [candidates, sel])

  function changeMaster(id: number) {
    setMasterId(id)
    setSel(defaultSelection(candidates, id)) // re-seed defaults around new master
  }

  function pick(fieldKey: string, source: number | "custom") {
    setSel((s) => ({ ...s, source: { ...s.source, [fieldKey]: source } }))
  }
  function setCustom(fieldKey: string, value: string) {
    setSel((s) => ({ ...s, custom: { ...s.custom, [fieldKey]: value }, source: { ...s.source, [fieldKey]: "custom" } }))
  }

  /** Prefer one record for every conflict where it has a value. */
  function preferRecord(id: number) {
    setSel((s) => {
      const next = { ...s.source }
      for (const r of rows) {
        if (!r.conflict) continue
        const u = candidates.find((c) => unitId(c) === id)
        if (u && norm(u[r.field.key]) !== "" && norm(u[r.field.key]).toLowerCase() !== "null") {
          next[String(r.field.key)] = id
        }
      }
      return { ...s, source: next }
    })
    toast.message("Applied that record to all conflicts")
  }

  async function doMerge() {
    const losers = candidates.filter((c) => unitId(c) !== masterId)
    try {
      await commit.mutateAsync({ master: merged, losers })
      toast.success("Records merged", { description: `${losers.length} marked as duplicate.` })
      setConfirm(false)
      router.push("/duplicates")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Merge failed")
    }
  }

  const visibleGroups = FIELD_GROUPS.map((g) => ({
    ...g,
    fields: g.fields.filter((f) => {
      const r = rowByKey.get(String(f.key))
      if (!r || r.empty) return false
      return onlyConflicts ? r.conflict : true
    }),
  })).filter((g) => g.fields.length > 0)

  const allConflictsResolved = stats.resolved === stats.conflicts

  const colLeft = "sticky left-0 z-20 bg-card"
  const colRight = "sticky right-0 z-20"

  return (
    <div className="flex h-full flex-col">
      {/* Top bar */}
      <div className="flex flex-wrap items-center gap-3 border-b bg-card px-4 py-3 md:px-6">
        <Button asChild variant="ghost" size="sm">
          <Link href="/duplicates">
            <ArrowLeft className="size-4" /> Back
          </Link>
        </Button>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-semibold">{displayValue(candidates[0]?.masterUnitName)}</h1>
            <ConfidencePill value={group.confidence} />
          </div>
          <p className="truncate text-xs text-muted-foreground">{group.matchReason}</p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSel(defaultSelection(candidates, masterId))
              toast.message("Reset to suggested values")
            }}
          >
            <Undo2 className="size-4" /> Reset
          </Button>
          <Button size="sm" disabled={!allConflictsResolved} onClick={() => setConfirm(true)}>
            <Merge className="size-4" /> Merge {ids.length} → 1
          </Button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="flex flex-wrap items-center gap-2 border-b bg-muted/30 px-4 py-2 text-xs md:px-6">
        <Chip icon={Sparkles} tone="primary">
          {stats.conflicts} conflicting field{stats.conflicts === 1 ? "" : "s"}
        </Chip>
        <Chip icon={CheckCircle2} tone={allConflictsResolved ? "success" : "warning"}>
          {stats.resolved}/{stats.conflicts} resolved
        </Chip>
        <Chip icon={Check} tone="muted">
          {stats.total - stats.conflicts - stats.empty} auto-matched
        </Chip>
        <label className="ml-auto flex cursor-pointer select-none items-center gap-1.5 text-muted-foreground">
          <input
            type="checkbox"
            checked={onlyConflicts}
            onChange={(e) => setOnlyConflicts(e.target.checked)}
            className="size-3.5 accent-[var(--primary)]"
          />
          Show only conflicts
        </label>
      </div>

      {/* Grid */}
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="min-w-max">
          {/* Candidate header */}
          <div className="sticky top-0 z-30 flex border-b bg-card shadow-sm">
            <div className={cn("flex w-44 shrink-0 items-center px-3 py-2 text-xs font-semibold text-muted-foreground", colLeft)}>
              Field
            </div>
            {candidates.map((u, i) => {
              const id = unitId(u)
              const isMaster = id === masterId
              return (
                <div
                  key={id}
                  className={cn(
                    "w-52 shrink-0 border-l px-3 py-2",
                    isMaster && "bg-primary/5",
                  )}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ background: `oklch(0.6 0.15 ${(i * 62) % 360})` }}
                    />
                    <span className="truncate text-xs font-semibold" title={displayValue(u.masterUnitName)}>
                      {displayValue(u.masterUnitName)}
                    </span>
                    {isMaster && (
                      <Badge tone="primary" className="ml-auto gap-0.5">
                        <Crown className="size-3" /> master
                      </Badge>
                    )}
                  </div>
                  <div className="mt-0.5 text-[10px] text-muted-foreground">ID {id}</div>
                  <div className="mt-1.5 flex gap-1">
                    {!isMaster && (
                      <button
                        onClick={() => changeMaster(id)}
                        className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground transition hover:border-primary/40 hover:text-primary"
                      >
                        Set master
                      </button>
                    )}
                    <button
                      onClick={() => preferRecord(id)}
                      className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground transition hover:border-primary/40 hover:text-primary"
                    >
                      Prefer all
                    </button>
                  </div>
                </div>
              )
            })}
            <div
              className={cn("flex w-60 shrink-0 items-center gap-1.5 border-l px-3 py-2", colRight)}
              style={{ background: "color-mix(in oklch, var(--success) 9%, var(--card))" }}
            >
              <CheckCircle2 className="size-4 text-[var(--success)]" />
              <span className="text-xs font-semibold text-[color-mix(in_oklch,var(--success)_75%,black)]">
                Merged result
              </span>
            </div>
          </div>

          {/* Rows by section */}
          {visibleGroups.map((g) => (
            <div key={g.title}>
              <div className={cn("flex items-center gap-2 border-b bg-muted/40 pr-3", colLeft)}>
                <div className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {g.title}
                </div>
                {g.title === "Unit Address" && (
                  <AddressDetectButton
                    district={String(merged.masterDistrict ?? "")}
                    address={
                      composeAddress([
                        merged.masterAddressHouseNo as string,
                        merged.masterAddressStreetName as string,
                        merged.masterVillage,
                        merged.masterPincode as string,
                      ]) || String(merged.masterAddress ?? "")
                    }
                    onResolve={(patch) => {
                      if (patch.mandal) setCustom("masterMandal", patch.mandal)
                      if (patch.village) setCustom("masterVillage", patch.village)
                    }}
                  />
                )}
              </div>
              {g.fields.map((f) => {
                const key = String(f.key)
                const r = rowByKey.get(key)!
                const chosen = sel.source[key]
                return (
                  <div key={key} className={cn("group flex border-b text-sm hover:bg-accent/20", r.conflict && "bg-[var(--warning)]/[0.06]")}>
                    <div className={cn("flex w-44 shrink-0 items-center gap-1 px-3 py-2 text-xs font-medium", colLeft)}>
                      {r.conflict && <ShieldAlert className="size-3 text-[var(--warning)]" />}
                      <span className="truncate" title={f.label}>
                        {f.label}
                      </span>
                    </div>

                    {candidates.map((u) => {
                      const id = unitId(u)
                      const val = displayValue(u[f.key], f.type)
                      const has = val !== "—"
                      const isChosen = chosen === id
                      return (
                        <button
                          key={id}
                          disabled={!has}
                          onClick={() => has && pick(key, id)}
                          className={cn(
                            "w-52 shrink-0 border-l px-3 py-2 text-left align-top transition-colors",
                            has ? "cursor-pointer hover:bg-primary/10" : "cursor-default text-muted-foreground/50",
                            isChosen && "bg-primary/15 ring-1 ring-inset ring-primary/40",
                          )}
                        >
                          <span className={cn("block truncate", isChosen && "font-medium text-primary")} title={val}>
                            {val}
                          </span>
                        </button>
                      )
                    })}

                    <MergedCell
                      className={colRight}
                      value={displayValue(merged[f.key], f.type)}
                      isCustom={chosen === "custom"}
                      editable={f.type !== "bool"}
                      onCustom={(v) => setCustom(key, v)}
                    />
                  </div>
                )
              })}
            </div>
          ))}

          {visibleGroups.length === 0 && (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No conflicts — all populated fields agree. Toggle “Show only conflicts” off to review everything.
            </div>
          )}
        </div>
      </div>

      {/* Confirm dialog */}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent className="p-5">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Merge className="size-4 text-primary" /> Confirm merge
            </DialogTitle>
            <DialogDescription>
              The master record will be updated with the merged values. The other{" "}
              {ids.length - 1} record{ids.length - 1 === 1 ? "" : "s"} will be marked as duplicate.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-2">
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Crown className="size-3.5" /> Survivor · ID {masterId}
              </div>
              <div className="mt-1 text-sm font-medium">{displayValue(merged.masterUnitName)}</div>
              <div className="text-xs text-muted-foreground">
                {displayValue(merged.masterNameOfEnterprenuer)} · {displayValue(merged.masterMobile)} ·{" "}
                {displayValue(merged.masterDistrict)}
              </div>
            </div>
            <div className="text-xs text-muted-foreground">
              Marked duplicate:{" "}
              {ids
                .filter((id) => id !== masterId)
                .map((id) => `#${id}`)
                .join(", ")}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setConfirm(false)} disabled={commit.isPending}>
              Cancel
            </Button>
            <Button onClick={doMerge} disabled={commit.isPending}>
              {commit.isPending ? <Loader2 className="size-4 animate-spin" /> : <Merge className="size-4" />}
              Merge records
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function MergedCell({
  value,
  isCustom,
  editable,
  onCustom,
  className,
}: {
  value: string
  isCustom: boolean
  editable: boolean
  onCustom: (v: string) => void
  className?: string
}) {
  const [editing, setEditing] = useState(false)
  return (
    <div
      className={cn("flex w-60 shrink-0 items-center gap-1 border-l px-3 py-2", className)}
      style={{ background: "color-mix(in oklch, var(--success) 8%, var(--card))" }}
    >
      {editing ? (
        <Input
          autoFocus
          defaultValue={value === "—" ? "" : value}
          onBlur={(e) => {
            onCustom(e.target.value)
            setEditing(false)
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              onCustom((e.target as HTMLInputElement).value)
              setEditing(false)
            }
          }}
          className="h-7 text-sm"
        />
      ) : (
        <>
          <span className="flex-1 truncate font-medium" title={value}>
            {value}
          </span>
          {isCustom && <Badge tone="muted">edited</Badge>}
          {editable && (
            <button
              onClick={() => setEditing(true)}
              className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition hover:bg-accent group-hover:opacity-100"
              title="Type a custom value"
            >
              <Pencil className="size-3" />
            </button>
          )}
        </>
      )}
    </div>
  )
}

function AddressDetectButton({
  district,
  address,
  onResolve,
}: {
  district?: string
  address: string
  onResolve: (patch: { mandal?: string; village?: string }) => void
}) {
  const [busy, setBusy] = useState(false)
  const canRun = !!district?.trim() && !!address.trim()

  async function run() {
    if (!canRun) {
      toast.message("Need a district + address", { description: "Pick those first, then detect." })
      return
    }
    setBusy(true)
    try {
      const r = await parseAddress(district!.trim(), address.trim())
      const patch: { mandal?: string; village?: string } = {}
      if (r.mandal?.trim()) patch.mandal = r.mandal.trim()
      if (r.village?.trim()) patch.village = r.village.trim()
      if (patch.mandal || patch.village) {
        onResolve(patch)
        toast.success("Mandal/village detected", {
          description: [patch.mandal && `Mandal: ${patch.mandal}`, patch.village && `Village: ${patch.village}`]
            .filter(Boolean)
            .join(" · "),
        })
      } else if (r.multipleMandals?.length || r.multipleVillages?.length) {
        toast.message("Ambiguous address", { description: "Open the record and pick from matches in Edit." })
      } else {
        toast.message("No match", { description: "Try a more complete address." })
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Parse failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={run}
      disabled={busy}
      className="inline-flex items-center gap-1 rounded border border-primary/30 bg-primary/5 px-2 py-0.5 text-[10px] font-medium text-primary transition hover:bg-primary/10 disabled:opacity-50"
      title="Detect mandal & village from the merged address"
    >
      {busy ? <Loader2 className="size-3 animate-spin" /> : <Sparkles className="size-3" />} Detect mandal/village
    </button>
  )
}

function Chip({
  icon: Icon,
  tone,
  children,
}: {
  icon: any
  tone: "primary" | "success" | "warning" | "muted"
  children: React.ReactNode
}) {
  return (
    <Badge tone={tone} className="gap-1 px-2 py-1">
      <Icon className="size-3" />
      {children}
    </Badge>
  )
}

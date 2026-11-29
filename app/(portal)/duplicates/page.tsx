"use client"

import Link from "next/link"
import { ArrowRight, Copy, Info, Layers, Users } from "lucide-react"
import { Card, Skeleton, Badge } from "@/components/ui/primitives"
import { ConfidencePill } from "@/components/status-badge"
import { useDuplicateGroups } from "@/hooks/use-msme"
import { displayValue } from "@/lib/field-schema"

export default function DuplicatesPage() {
  const { data, isLoading, isError, error } = useDuplicateGroups()
  const groups = data ?? []
  const totalDupes = groups.reduce((n, g) => n + g.candidates.length, 0)

  return (
    <div className="mx-auto max-w-[1200px] space-y-4 p-4 md:p-6">
      <header>
        <h1 className="text-lg font-semibold">Duplicate MSMEs</h1>
        <p className="text-sm text-muted-foreground">
          Groups of likely-duplicate registrations. Open a group to compare and merge into one clean record.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat icon={Layers} label="Duplicate groups" value={isLoading ? "—" : String(groups.length)} />
        <Stat icon={Users} label="Records involved" value={isLoading ? "—" : String(totalDupes)} />
        <Stat
          icon={Copy}
          label="Avg group size"
          value={isLoading || !groups.length ? "—" : (totalDupes / groups.length).toFixed(1)}
        />
      </div>

      <div className="space-y-3">
        {isError ? (
          <Card className="flex flex-col items-center gap-2 p-10 text-center text-sm text-muted-foreground">
            <Info className="size-5 text-destructive" />
            {error instanceof Error ? error.message : "Could not load MSME records for clustering."}
          </Card>
        ) : null}
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />)
          : isError
            ? null
            : groups.map((g) => {
              const anchor = g.candidates[0]?.unit
              return (
                <Link key={g.groupId} href={`/duplicates/${g.groupId}`}>
                  <Card className="group flex items-center gap-4 p-4 transition-colors hover:border-primary/40 hover:bg-accent/30">
                    <div className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Copy className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-medium">{displayValue(anchor?.masterUnitName)}</span>
                        <Badge tone="muted">{g.candidates.length} records</Badge>
                        <ConfidencePill value={g.confidence} />
                      </div>
                      <div className="mt-1 truncate text-sm text-muted-foreground">
                        {displayValue(anchor?.masterDistrict)} · {displayValue(anchor?.masterMandal)} —{" "}
                        <span className="text-xs">{g.matchReason}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {g.candidates.slice(0, 5).map((c, i) => (
                          <span
                            key={i}
                            className="truncate rounded border bg-muted/40 px-1.5 py-0.5 text-[11px] text-muted-foreground"
                          >
                            {displayValue(c.unit.masterUnitName)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </Card>
                </Link>
              )
            })}
        {!isLoading && !isError && groups.length === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground">No duplicate groups to review. 🎉</Card>
        )}
      </div>
    </div>
  )
}

function Stat({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <Card className="flex items-center gap-3 p-3.5">
      <div className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="size-4" />
      </div>
      <div>
        <div className="text-lg font-semibold leading-none">{value}</div>
        <div className="text-xs text-muted-foreground">{label}</div>
      </div>
    </Card>
  )
}

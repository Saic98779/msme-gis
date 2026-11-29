"use client"

import { useState } from "react"
import { Loader2, MapPin, Wand2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input, Badge } from "@/components/ui/primitives"
import { parseAddress } from "@/lib/api/address"
import type { AddressParseResult } from "@/lib/types"

export function AddressAutofill({
  district,
  defaultAddress,
  onPick,
}: {
  district?: string
  defaultAddress: string
  /** called with whichever of mandal/village got resolved or chosen */
  onPick: (patch: { mandal?: string; village?: string }) => void
}) {
  const [address, setAddress] = useState(defaultAddress)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AddressParseResult | null>(null)

  const canRun = !!district?.trim() && !!address.trim()

  async function run() {
    if (!canRun) return
    setBusy(true)
    setResult(null)
    try {
      const r = await parseAddress(district!.trim(), address.trim())
      setResult(r)
      const patch: { mandal?: string; village?: string } = {}
      if (r.mandal?.trim()) patch.mandal = r.mandal.trim()
      if (r.village?.trim()) patch.village = r.village.trim()
      if (patch.mandal || patch.village) {
        onPick(patch)
        toast.success("Address detected", {
          description: [patch.mandal && `Mandal: ${patch.mandal}`, patch.village && `Village: ${patch.village}`]
            .filter(Boolean)
            .join(" · "),
        })
      } else if (!(r.multipleMandals?.length || r.multipleVillages?.length)) {
        toast.message("No mandal/village matched", { description: "Try a more complete address." })
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Address parse failed")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-lg border border-dashed border-primary/30 bg-primary/[0.04] p-3">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
        <Wand2 className="size-3.5" /> Auto-detect mandal &amp; village
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <MapPin className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Full address (door, street, village, pin)"
            className="pl-8"
          />
        </div>
        <Button type="button" size="sm" onClick={run} disabled={!canRun || busy} className="shrink-0">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Wand2 className="size-4" />} Detect
        </Button>
      </div>

      {!district?.trim() && (
        <p className="mt-1.5 text-[11px] text-muted-foreground">Set a district first — it is required to parse.</p>
      )}

      {/* ambiguous matches -> let the user pick */}
      {result?.multipleMandals && result.multipleMandals.length > 0 && !result.mandal && (
        <PickRow
          label="Mandal"
          options={result.multipleMandals}
          onPick={(v) => {
            onPick({ mandal: v })
            toast.success(`Mandal set to ${v}`)
          }}
        />
      )}
      {result?.multipleVillages && result.multipleVillages.length > 0 && !result.village && (
        <PickRow
          label="Village"
          options={result.multipleVillages}
          onPick={(v) => {
            onPick({ village: v })
            toast.success(`Village set to ${v}`)
          }}
        />
      )}
    </div>
  )
}

function PickRow({ label, options, onPick }: { label: string; options: string[]; onPick: (v: string) => void }) {
  return (
    <div className="mt-2">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Badge tone="warning">{options.length} matches</Badge> Pick a {label.toLowerCase()}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            onClick={() => onPick(o)}
            className="rounded-full border bg-card px-2.5 py-1 text-xs transition hover:border-primary/50 hover:bg-primary/10 hover:text-primary"
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

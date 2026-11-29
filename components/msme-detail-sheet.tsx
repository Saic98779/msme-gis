"use client"

import { useEffect, useState } from "react"
import { Loader2, Pencil, Save, X } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/primitives"
import { StatusBadge } from "@/components/status-badge"
import { AddressAutofill } from "@/components/address-autofill"
import { composeAddress } from "@/lib/api/address"
import { FIELD_GROUPS, displayValue } from "@/lib/field-schema"
import { useUpdateMsme } from "@/hooks/use-msme"
import { pk } from "@/lib/api/msme"
import type { MsmeUnit } from "@/lib/types"

export function MsmeDetailSheet({ unit, onClose }: { unit: MsmeUnit | null; onClose: () => void }) {
  const update = useUpdateMsme()
  const [edit, setEdit] = useState(false)
  const [draft, setDraft] = useState<MsmeUnit>({})

  useEffect(() => {
    if (unit) setDraft(unit)
    setEdit(false)
  }, [unit])

  async function save() {
    try {
      await update.mutateAsync(draft)
      toast.success("Enterprise updated")
      setEdit(false)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed")
    }
  }

  const view = edit ? draft : unit

  return (
    <Dialog open={unit != null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent side="right" className="flex flex-col p-0">
        <div className="flex items-center justify-between border-b px-5 py-3">
          <div className="min-w-0">
            <DialogTitle className="truncate">{displayValue(view?.masterUnitName)}</DialogTitle>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <span>ID {view?.identifierNumber ?? pk(view ?? {})}</span>
              <StatusBadge status={view?.cataloguePresentStatus || view?.catalogueUnitStatus} />
              {view?.isDuplicate || view?.unitNameDuplicate ? <StatusBadge status="Duplicate" /> : null}
            </div>
          </div>
          <div className="flex items-center gap-2 pr-6">
            {!edit ? (
              <Button size="sm" variant="outline" onClick={() => setEdit(true)}>
                <Pencil className="size-3.5" /> Edit
              </Button>
            ) : (
              <>
                <Button size="sm" variant="ghost" onClick={() => setEdit(false)}>
                  <X className="size-3.5" /> Cancel
                </Button>
                <Button size="sm" onClick={save} disabled={update.isPending}>
                  {update.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
          <div className="space-y-5">
            {FIELD_GROUPS.map((g) => (
              <section key={g.title}>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {g.title}
                </h3>
                {edit && g.title === "Address" && (
                  <div className="mb-3">
                    <AddressAutofill
                      district={String(draft.masterDistrict ?? "")}
                      defaultAddress={
                        composeAddress([
                          draft.masterAddressHouseNo as string,
                          draft.masterAddressStreetName as string,
                          draft.masterVillage,
                          draft.masterPincode as string,
                        ]) || String(draft.masterAddress ?? "")
                      }
                      onPick={(patch) =>
                        setDraft((d) => ({
                          ...d,
                          ...(patch.mandal ? { masterMandal: patch.mandal } : {}),
                          ...(patch.village ? { masterVillage: patch.village } : {}),
                        }))
                      }
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                  {g.fields.map((f) => (
                    <div key={String(f.key)} className="min-w-0">
                      <div className="text-[11px] text-muted-foreground">{f.label}</div>
                      {edit && f.type !== "bool" ? (
                        <Input
                          className="mt-0.5 h-8 text-sm"
                          value={(draft[f.key] as string) ?? ""}
                          onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))}
                        />
                      ) : (
                        <div className="truncate text-sm font-medium" title={displayValue(view?.[f.key], f.type)}>
                          {displayValue(view?.[f.key], f.type)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

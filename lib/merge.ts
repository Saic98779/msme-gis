import type { MsmeUnit } from "./types"
import { ALL_FIELDS, type FieldDef } from "./field-schema"
import { unitId } from "./api/msme"
import { norm } from "./utils"

export interface FieldOption {
  /** unit id that holds this value, or "custom" */
  source: number | "custom"
  raw: unknown
}

export interface FieldRow {
  field: FieldDef
  /** distinct non-empty values across candidates */
  options: FieldOption[]
  /** candidates disagree on a non-empty value */
  conflict: boolean
  /** every candidate that has a value agrees */
  agreed: boolean
  /** no candidate has a value */
  empty: boolean
}

export interface MergeSelection {
  // fieldKey -> chosen source (unit id or "custom")
  source: Record<string, number | "custom">
  // fieldKey -> custom typed value (only when source === "custom")
  custom: Record<string, string>
}

function sameVal(a: unknown, b: unknown): boolean {
  return norm(a).toLowerCase() === norm(b).toLowerCase()
}

export function buildRows(candidates: MsmeUnit[]): FieldRow[] {
  return ALL_FIELDS.map((field) => {
    const options: FieldOption[] = []
    for (const u of candidates) {
      const v = u[field.key]
      if (norm(v) === "" || norm(v).toLowerCase() === "null") continue
      if (!options.some((o) => sameVal(o.raw, v))) options.push({ source: unitId(u), raw: v })
    }
    const empty = options.length === 0
    const conflict = options.length > 1
    return { field, options, conflict, agreed: options.length === 1, empty }
  })
}

/** Pick sensible defaults: agreed values auto-filled; conflicts default to the master's value (or first). */
export function defaultSelection(candidates: MsmeUnit[], masterId: number): MergeSelection {
  const rows = buildRows(candidates)
  const source: Record<string, number | "custom"> = {}
  const master = candidates.find((c) => unitId(c) === masterId)
  for (const row of rows) {
    const key = String(row.field.key)
    if (row.empty) continue
    if (row.agreed) {
      source[key] = row.options[0].source as number
      continue
    }
    // conflict: prefer master's non-empty value, else the value held by the most candidates
    const masterVal = master ? master[row.field.key] : undefined
    if (norm(masterVal) !== "" && norm(masterVal).toLowerCase() !== "null") {
      source[key] = masterId
    } else {
      source[key] = pickMostCommon(candidates, row.field)
    }
  }
  return { source, custom: {} }
}

function pickMostCommon(candidates: MsmeUnit[], field: FieldDef): number {
  const counts = new Map<string, { id: number; n: number }>()
  for (const u of candidates) {
    const v = norm(u[field.key])
    if (!v || v.toLowerCase() === "null") continue
    const k = v.toLowerCase()
    const e = counts.get(k)
    if (e) e.n++
    else counts.set(k, { id: unitId(u), n: 1 })
  }
  let best = { id: unitId(candidates[0]), n: -1 }
  for (const e of counts.values()) if (e.n > best.n) best = e
  return best.id
}

/** Compose the merged unit from the current selection. */
export function composeMerged(candidates: MsmeUnit[], masterId: number, sel: MergeSelection): MsmeUnit {
  const byId = new Map(candidates.map((c) => [unitId(c), c]))
  const merged: MsmeUnit = { ...(byId.get(masterId) ?? candidates[0]) }
  for (const field of ALL_FIELDS) {
    const key = String(field.key)
    const src = sel.source[key]
    if (src === undefined) continue
    if (src === "custom") {
      ;(merged as any)[field.key] = sel.custom[key] ?? ""
    } else {
      const u = byId.get(src)
      if (u) (merged as any)[field.key] = u[field.key]
    }
  }
  merged.isDuplicate = false
  return merged
}

export interface MergeStats {
  total: number
  conflicts: number
  resolved: number
  empty: number
}

export function mergeStats(candidates: MsmeUnit[], sel: MergeSelection): MergeStats {
  const rows = buildRows(candidates)
  let conflicts = 0
  let resolved = 0
  let empty = 0
  for (const row of rows) {
    if (row.empty) {
      empty++
      continue
    }
    if (row.conflict) {
      conflicts++
      if (sel.source[String(row.field.key)] !== undefined) resolved++
    }
  }
  return { total: rows.length, conflicts, resolved, empty }
}

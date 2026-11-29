import type { DuplicateGroup, MsmeUnit } from "./types"
import { ALL_FIELDS } from "./field-schema"
import { unitId } from "./api/msme"
import { norm } from "./utils"

// Client-side duplicate grouping over Enterprise Master rows.
// Primary signal is the backend-computed key (strictDuplicateKey /
// masterUnitNameKey). We also block on shared mobile / Udyam no and on
// normalized name within a district as a safety net.

const digits = (v: unknown) => norm(v).replace(/\D/g, "")
const up = (v: unknown) => norm(v).toUpperCase().replace(/\s+/g, "")
export const normName = (v: unknown) =>
  norm(v)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|and|m\/s|ms|unit|units|pvt|ltd|private|limited)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim()

class DSU {
  parent = new Map<number, number>()
  find(x: number): number {
    if (!this.parent.has(x)) this.parent.set(x, x)
    let r = x
    while (this.parent.get(r) !== r) r = this.parent.get(r)!
    let c = x
    while (this.parent.get(c) !== r) {
      const n = this.parent.get(c)!
      this.parent.set(c, r)
      c = n
    }
    return r
  }
  union(a: number, b: number) {
    const ra = this.find(a)
    const rb = this.find(b)
    if (ra !== rb) this.parent.set(ra, rb)
  }
}

export function pairScore(a: MsmeUnit, b: MsmeUnit): number {
  let total = 0
  let match = 0
  for (const f of ALL_FIELDS) {
    const av = norm(a[f.key])
    const bv = norm(b[f.key])
    if (!av && !bv) continue
    const w = f.key_identity ? 2 : 1
    total += w
    if (av && bv && av.toLowerCase() === bv.toLowerCase()) match += w
  }
  return total ? match / total : 0
}

function completeness(u: MsmeUnit): number {
  return ALL_FIELDS.reduce((n, f) => n + (norm(u[f.key]) && norm(u[f.key]).toLowerCase() !== "null" ? 1 : 0), 0)
}

export function clusterDuplicates(units: MsmeUnit[]): DuplicateGroup[] {
  const valid = units.filter((u) => unitId(u) > 0)
  const byId = new Map(valid.map((u) => [unitId(u), u]))
  const dsu = new DSU()
  for (const u of valid) dsu.find(unitId(u))

  const edgeReason: Array<[number, number, string]> = []

  // helper: bucket by a derived key and union within each bucket
  const block = (keyFn: (u: MsmeUnit) => string, reason: string, min = 1) => {
    const map = new Map<string, number[]>()
    for (const u of valid) {
      const k = keyFn(u)
      if (k && k.length >= min) {
        if (!map.has(k)) map.set(k, [])
        map.get(k)!.push(unitId(u))
      }
    }
    for (const ids of map.values()) {
      if (ids.length < 2) continue
      for (let i = 1; i < ids.length; i++) {
        dsu.union(ids[0], ids[i])
        edgeReason.push([ids[0], ids[i], reason])
      }
    }
  }

  // 1) backend duplicate keys (authoritative)
  block((u) => up(u.strictDuplicateKey), "name", 2)
  block((u) => up(u.masterUnitNameKey), "name", 2)
  // 2) strong identifiers
  block((u) => digits(u.masterMobile), "mobile", 10)
  block((u) => up(u.udyamUdyamRegistrationNo), "Udyam number", 8)
  // 3) same normalized name within a district
  block((u) => {
    const n = normName(u.masterUnitNameClean || u.masterUnitName)
    const d = norm(u.masterDistrict).toLowerCase()
    return n.length >= 4 ? `${n}|${d}` : ""
  }, "location")

  // collect clusters
  const clusters = new Map<number, number[]>()
  for (const u of valid) {
    const r = dsu.find(unitId(u))
    if (!clusters.has(r)) clusters.set(r, [])
    clusters.get(r)!.push(unitId(u))
  }

  const reasons = new Map<number, Set<string>>()
  for (const [a, , reason] of edgeReason) {
    const r = dsu.find(a)
    if (!reasons.has(r)) reasons.set(r, new Set())
    reasons.get(r)!.add(reason)
  }

  const groups: DuplicateGroup[] = []
  for (const [root, ids] of clusters) {
    if (ids.length < 2) continue
    const members = ids.map((id) => byId.get(id)!).sort((a, b) => completeness(b) - completeness(a))
    let conf = 0
    for (let i = 0; i < members.length; i++)
      for (let j = i + 1; j < members.length; j++) conf = Math.max(conf, pairScore(members[i], members[j]))
    const rs = reasons.get(root)
    const matchReason = rs && rs.size ? `Matched on ${[...rs].join(", ")}` : "Likely duplicate"
    const anchor = members[0]
    groups.push({
      groupId: `grp-${[...ids].sort((a, b) => a - b).join("_")}`,
      matchReason,
      confidence: conf,
      candidates: members.map((u, i) => ({ unit: u, score: i === 0 ? 1 : pairScore(anchor, u) })),
    })
  }

  groups.sort((a, b) => b.confidence - a.confidence || b.candidates.length - a.candidates.length)
  return groups
}

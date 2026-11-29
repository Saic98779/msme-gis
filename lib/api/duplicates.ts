import type { DuplicateGroup, MsmeUnit } from "../types"
import { searchMsme } from "./msme"
import { clusterDuplicates } from "../duplicate-cluster"

/**
 * Duplicate groups — LIVE from Enterprise Master.
 *
 * The backend already flags duplicates (unitNameDuplicate / masterUnitNameKey /
 * unitNameOccurrences). We query only the flagged records, then cluster them by
 * that key (see ../duplicate-cluster.ts). No dedicated grouping endpoint exists;
 * if one ships, swap fetchDuplicateGroups' body.
 */

const PAGE_SIZE = 100
const PAGES = 3 // pulled in parallel
const DUP_FILTER = { unitNameDuplicate: true }

let cache: { at: number; groups: DuplicateGroup[] } | null = null
const TTL = 120_000

async function fetchUnits(): Promise<MsmeUnit[]> {
  const pages = await Promise.all(
    Array.from({ length: PAGES }, (_, i) =>
      searchMsme({ filters: DUP_FILTER, page: i + 1, size: PAGE_SIZE }).then((r) => r.content).catch(() => []),
    ),
  )
  return pages.flat()
}

export async function fetchDuplicateGroups(): Promise<DuplicateGroup[]> {
  const units = await fetchUnits()
  const groups = clusterDuplicates(units)
  cache = { at: Date.now(), groups }
  return groups
}

export async function fetchDuplicateGroup(groupId: string): Promise<DuplicateGroup | null> {
  if (cache && Date.now() - cache.at < TTL) {
    const hit = cache.groups.find((g) => g.groupId === groupId)
    if (hit) return hit
  }
  const groups = await fetchDuplicateGroups()
  return groups.find((g) => g.groupId === groupId) ?? null
}

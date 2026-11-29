import { api } from "./client"
import type { EnterprisePage, EnterpriseSearchRequest, MsmeUnit, PageResult } from "../types"

// Enterprise Master is the live data source (public, no auth).
//   POST /api/v1/enterprise-master/search   (page is 1-based)
//   PUT  /api/v1/enterprise-master/{id}

function toPage(raw: unknown, reqPage: number, reqSize: number): PageResult<MsmeUnit> {
  const p = (raw ?? {}) as Partial<EnterprisePage>
  const content = (p.content ?? []) as MsmeUnit[]
  const totalElements = Number(p.totalElements ?? content.length)
  const totalPages = Number(p.totalPages ?? Math.max(1, Math.ceil(totalElements / Math.max(1, reqSize))))
  const page = Number(p.pageNumber ?? reqPage)
  const size = Number(p.pageSize ?? reqSize)
  return { content: Array.isArray(content) ? content : [], totalElements, totalPages, page, size }
}

/** Build the dynamic filter map the API expects from our simple fields. */
function buildFilters(req: EnterpriseSearchRequest): Record<string, unknown> {
  const filters: Record<string, unknown> = { ...(req.filters ?? {}) }
  if (req.unitName?.trim()) filters.masterUnitName = req.unitName.trim()
  if (req.mobileNumber?.trim()) filters.masterMobile = req.mobileNumber.trim()
  if (req.district?.trim()) filters.masterDistrict = req.district.trim()
  return filters
}

export async function searchMsme(req: EnterpriseSearchRequest): Promise<PageResult<MsmeUnit>> {
  const page = req.page ?? 1
  const size = req.size ?? 20
  const raw = await api("/api/v1/enterprise-master/search", {
    method: "POST",
    auth: false,
    body: { filters: buildFilters(req), page, size },
  })
  return toPage(raw, page, size)
}

export async function updateMsme(unit: MsmeUnit): Promise<MsmeUnit> {
  const id = pk(unit)
  const raw = await api(`/api/v1/enterprise-master/${encodeURIComponent(id)}`, {
    method: "PUT",
    auth: false,
    body: unit,
  })
  return (raw as MsmeUnit) ?? unit
}

/** Numeric id used for keys / clustering. */
export function unitId(u: MsmeUnit): number {
  return Number(u.identifierNumber ?? 0)
}

/** Mongo id used as the update path param. */
export function pk(u: MsmeUnit): string {
  return String(u.id ?? u.identifierNumber ?? "")
}

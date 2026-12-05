import { api } from "./client"
import type { EnterprisePage } from "../types"
import { getCache, setCache } from "../geo-cache"
import { canonSector } from "../map-filters"

// Geocoded points for the map view.
// The backend exposes lat/lng on a subset of records; we query only those
// (server-side filter) and stream them in pages so markers appear as they load.

export interface GeoPoint {
  id: string
  name: string
  lat: number
  lng: number
  district: string
  mandal: string
  sector: string
  category: string // MICRO | SMALL | MEDIUM | "" (unclassified)
  investLakhs: number
  status: string // WORKING | CLOSED | ...
  pollution: string // Green | Orange | White | Red
  social: string
  women: boolean | null
  exportUnit: boolean | null
  loan: string
  industrialPark: string // "In Industrial Estate" | "Not In Industrial Estate" | ""
  parkName: string
  dataSource: string
  product: string
  rawMaterial: string
  mobile: string
  entrepreneur: string
}

export interface LoadMeta {
  total: number // total geocoded records upstream
  loaded: number // points emitted so far
  done: boolean
  fromCache?: boolean
}

// Telangana bounding box — reject stray coordinates.
const TG = { minLat: 15.5, maxLat: 20.5, minLng: 76.5, maxLng: 81.9 }

const str = (v: unknown) => (v == null ? "" : String(v)).trim()
const bool = (v: unknown): boolean | null =>
  v == null || v === "" ? null : /^(y|yes|true|1)$/i.test(String(v)) ? true : /^(n|no|false|0)$/i.test(String(v)) ? false : null

function toPoint(r: Record<string, unknown>): GeoPoint | null {
  const lat = Number(r.masterLatitude)
  const lng = Number(r.masterLongitude)
  if (!isFinite(lat) || !isFinite(lng) || lat === 0 || lng === 0) return null
  if (lat < TG.minLat || lat > TG.maxLat || lng < TG.minLng || lng > TG.maxLng) return null
  return {
    id: str(r.id) || str(r.identifierNumber),
    name: str(r.masterUnitName) || "—",
    lat,
    lng,
    district: str(r.masterDistrict).toUpperCase(),
    mandal: str(r.masterMandal),
    sector: canonSector(str(r.masterSector)),
    category: str(r.masterMsmeCategory).toUpperCase(),
    investLakhs: Number(r.masterInvestmentLakhs) || 0,
    status: str(r.cataloguePresentStatus).toUpperCase(),
    pollution: str(r.masterPollutionCategory),
    social: str(r.masterSocialCategory),
    women: bool(r.masterWomenEnterprenuer),
    exportUnit: bool(r.catalogueIsUnitExport),
    loan: str(r.catalogueLoanScheme),
    industrialPark: str(r.catalogueIndustrialPark),
    parkName: str(r.catalogueIndustryParkName),
    dataSource: str(r.dataSource),
    product: str(r.masterProductName),
    rawMaterial: str(r.masterRawMaterial),
    mobile: str(r.masterMobile),
    entrepreneur: str(r.masterNameOfEnterprenuer),
  }
}

const GEO_FILTER = { masterLatitude: { $ne: null }, masterLongitude: { $ne: null } }

async function fetchPage(page: number, size: number, district?: string, signal?: AbortSignal): Promise<EnterprisePage> {
  const filters: Record<string, unknown> = { ...GEO_FILTER }
  if (district) filters.masterDistrict = district
  return api<EnterprisePage>("/api/v1/enterprise-master/search", {
    method: "POST",
    auth: false,
    body: { filters, page, size },
    signal,
  })
}

interface LoadOpts {
  district?: string
  size?: number
  maxPoints?: number
  concurrency?: number
  signal?: AbortSignal
  /** skip the cache and re-fetch from upstream */
  force?: boolean
  onBatch: (pts: GeoPoint[], meta: LoadMeta) => void
}

/**
 * Stream geocoded points. Resolves when the cap (maxPoints) or the last page is
 * reached. Each page's points are handed to onBatch as they arrive so the map
 * fills progressively. Results are cached (memory + IndexedDB) and served from
 * cache on later visits unless `force` is set.
 */
export async function loadGeoPoints(opts: LoadOpts): Promise<void> {
  const size = opts.size ?? 500
  const maxPoints = opts.maxPoints ?? 12000
  const concurrency = opts.concurrency ?? 4
  // bump the version prefix whenever the point cap / shape changes to
  // invalidate stale cached sets
  const cacheKey = `v8:${opts.district ? `d:${opts.district}` : "all"}`
  let loaded = 0
  const acc: GeoPoint[] = []

  // Serve from cache when fresh.
  if (!opts.force) {
    const cached = await getCache(cacheKey)
    if (cached) {
      if (opts.signal?.aborted) return
      opts.onBatch(cached.points, { total: cached.total || cached.points.length, loaded: cached.points.length, done: true, fromCache: true })
      return
    }
  }

  // The upstream pager is ZERO-BASED (Spring Pageable): page 0 is the first
  // page, and requesting page N returns the (N+1)th page. Paging from 1 would
  // silently skip the entire first page (= `size` records) every load — that
  // was the long-standing "missing ~1000 rows" gap. So we start at page 0 and
  // fetch pages 0 .. maxPages-1.
  const first = await fetchPage(0, size, opts.district, opts.signal)
  if (opts.signal?.aborted) return
  const total = Number(first.totalElements ?? 0)
  const totalPages = Number(first.totalPages ?? 1)
  const maxPages = Math.min(totalPages, Math.ceil(maxPoints / size))

  const emit = (content: unknown) => {
    const pts = (Array.isArray(content) ? content : [])
      .map((r) => toPoint(r as Record<string, unknown>))
      .filter((p): p is GeoPoint => p !== null)
    loaded += pts.length
    for (const p of pts) acc.push(p)
    opts.onBatch(pts, { total, loaded, done: false })
  }
  emit(first.content)

  // Fetch one page with retries — the upstream is slow and occasionally times
  // out; dropping a failed page would silently lose ~500 records (a visible gap
  // in the loaded total), so retry with backoff before giving up.
  const RETRIES = 6
  const fetchPageRetry = async (page: number): Promise<EnterprisePage | null> => {
    for (let attempt = 0; attempt <= RETRIES; attempt++) {
      if (opts.signal?.aborted) return null
      try {
        return await fetchPage(page, size, opts.district, opts.signal)
      } catch {
        if (attempt === RETRIES) return null
        // longer, capped backoff — the upstream is slow (~10-15s/page) and
        // sheds connections under load; give it room to recover before retrying
        await new Promise((r) => setTimeout(r, Math.min(600 * (attempt + 1), 4000)))
      }
    }
    return null
  }

  // Remaining pages in limited-concurrency batches. Track pages that still
  // failed after retries so we can reconcile them afterwards.
  const failed: number[] = []
  let next = 1 // page 0 already fetched above; remaining are 1 .. maxPages-1
  const runWorker = async () => {
    while (next < maxPages && !opts.signal?.aborted && loaded < maxPoints) {
      const page = next++
      const res = await fetchPageRetry(page)
      if (opts.signal?.aborted) return
      if (res) emit(res.content)
      else failed.push(page)
    }
  }
  await Promise.all(Array.from({ length: concurrency }, runWorker))

  // Reconciliation pass — the upstream sheds a connection under the parallel
  // load, so a page occasionally exhausts its retries mid-run (one ~500-row
  // gap). Re-fetch those pages serially now that the parallel load is done and
  // the backend is idle; one slow page at a time almost always succeeds.
  for (const page of failed) {
    if (opts.signal?.aborted || loaded >= maxPoints) break
    const res = await fetchPageRetry(page)
    if (res) emit(res.content)
  }

  if (!opts.signal?.aborted) {
    // Persist the full set for next time (fire-and-forget).
    void setCache(cacheKey, acc, total)
    opts.onBatch([], { total, loaded, done: true })
  }
}

import type { GeoPoint } from "./api/geo"

export interface MapFilters {
  invest: Set<string> // bucket keys (OR)
  district: Set<string>
  sector: Set<string>
  category: Set<string> // MICRO | SMALL | MEDIUM | UNCLASSIFIED
  status: Set<string> // WORKING | CLOSED | OTHER
  pollution: Set<string> // Green | Orange | White | Red | Unclassified
  social: Set<string>
  loan: Set<string>
  women: "all" | "yes" | "no"
  exportUnit: "all" | "yes" | "no"
  industrialPark: "all" | "in" | "out"
  dataSource: Set<string>
  q: string // global: unit name / entrepreneur
  product: string // product name search
  rawMaterial: string // raw material search
}

export const emptyFilters = (): MapFilters => ({
  invest: new Set(),
  district: new Set(),
  sector: new Set(),
  category: new Set(),
  status: new Set(),
  pollution: new Set(),
  social: new Set(),
  loan: new Set(),
  women: "all",
  exportUnit: "all",
  industrialPark: "all",
  dataSource: new Set(),
  q: "",
  product: "",
  rawMaterial: "",
})

// Investment buckets (masterInvestmentLakhs is in ₹ lakhs; 1 Cr = 100 L).
export const INVEST_BUCKETS: { key: string; label: string; test: (l: number) => boolean }[] = [
  { key: "0-5", label: "0-5L", test: (l) => l > 0 && l <= 5 },
  { key: "5-10", label: "5-10L", test: (l) => l > 5 && l <= 10 },
  { key: "gt10", label: ">10L", test: (l) => l > 10 },
  { key: "gt25", label: ">25L", test: (l) => l > 25 },
  { key: "gt50", label: ">50L", test: (l) => l > 50 },
  { key: "gt100", label: ">1Cr", test: (l) => l > 100 },
  { key: "gt500", label: ">5Cr", test: (l) => l > 500 },
  { key: "gt1000", label: ">10Cr", test: (l) => l > 1000 },
]

export const CATEGORIES = ["MICRO", "SMALL", "MEDIUM", "UNCLASSIFIED"] as const
export const POLLUTION = ["Green", "Orange", "White", "Red", "Unclassified"] as const
export const STATUSES: { key: string; label: string }[] = [
  { key: "WORKING", label: "Working / Ongoing" },
  { key: "CLOSED", label: "Closed" },
  { key: "OTHER", label: "Seasonal / Other" },
]

export const catOf = (p: GeoPoint) => (CATEGORIES.includes(p.category as never) ? p.category : "UNCLASSIFIED")
export const pollOf = (p: GeoPoint) => {
  const v = p.pollution
  return v && POLLUTION.includes(v as never) ? v : "Unclassified"
}
export const statusOf = (p: GeoPoint) => (p.status === "WORKING" ? "WORKING" : p.status === "CLOSED" ? "CLOSED" : "OTHER")

// Loan scheme — upstream has numeric/placeholder junk ("0", "NOT PROVIDED");
// treat those as "no scheme" so the filter list stays meaningful.
export const loanOf = (p: GeoPoint): string => {
  const v = p.loan.trim()
  if (!v || v === "0" || /^not provided$/i.test(v)) return ""
  return v
}
// Sector — upstream sends the same sector in inconsistent casing
// (e.g. "IT SERVICES" vs "IT Services"), which would otherwise show as two
// separate options in the filter. Canonicalize case-insensitively against the
// known sector vocabulary so each sector appears once; anything unrecognized
// passes through unchanged (trimmed).
const SECTOR_CANON = [
  "Aerospace and Defence",
  "Agro based incl Cold Storages",
  "Automobile",
  "Beverages",
  "Cement, Cement & Concrete Products, Fly Ash Bricks",
  "Electrical and Electronic Products",
  "Engineering",
  "Fertilizers Organic and Inorganic, Pesticides, Insecticides, and Other Related",
  "Food Processing",
  "Granite and Stone Crushing",
  "IT Services",
  "Logistics & Warehousing",
  "Paper and Printing",
  "Pharmaceuticals and Chemicals",
  "Plastic and Rubber",
  "R&D",
  "Retail, Trading & Services",
  "Solar and Other Renewable Energy",
  "Textiles",
  "Thermal Power Plant",
  "Wood and Leather",
]
const SECTOR_BY_KEY = new Map(SECTOR_CANON.map((s) => [s.toLowerCase(), s]))
export const canonSector = (raw: string): string => {
  const v = (raw ?? "").trim()
  return SECTOR_BY_KEY.get(v.toLowerCase()) ?? v
}

// Industrial park/estate — map the free-text flag to in / out / unknown.
export const parkOf = (p: GeoPoint): "in" | "out" | "" => {
  const v = p.industrialPark.toLowerCase()
  if (!v) return ""
  if (v.includes("not in")) return "out"
  if (v.includes("in ")) return "in"
  return ""
}

export function matches(p: GeoPoint, f: MapFilters): boolean {
  if (f.invest.size) {
    const ok = INVEST_BUCKETS.some((b) => f.invest.has(b.key) && b.test(p.investLakhs))
    if (!ok) return false
  }
  if (f.district.size && !f.district.has(p.district)) return false
  if (f.sector.size && !f.sector.has(p.sector)) return false
  if (f.category.size && !f.category.has(catOf(p))) return false
  if (f.status.size && !f.status.has(statusOf(p))) return false
  if (f.pollution.size && !f.pollution.has(pollOf(p))) return false
  if (f.social.size && !f.social.has(p.social || "Unknown")) return false
  if (f.loan.size && !f.loan.has(loanOf(p))) return false
  if (f.women !== "all" && (f.women === "yes") !== (p.women === true)) return false
  if (f.exportUnit !== "all" && (f.exportUnit === "yes") !== (p.exportUnit === true)) return false
  if (f.industrialPark !== "all" && parkOf(p) !== f.industrialPark) return false
  if (f.dataSource.size && !f.dataSource.has(p.dataSource || "Unknown")) return false
  if (f.q.trim()) {
    const q = f.q.trim().toLowerCase()
    // global search covers unit name + entrepreneur; product / raw material
    // have their own dedicated search fields
    const hay = `${p.name} ${p.entrepreneur}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  if (f.product.trim() && !p.product.toLowerCase().includes(f.product.trim().toLowerCase())) return false
  if (f.rawMaterial.trim() && !p.rawMaterial.toLowerCase().includes(f.rawMaterial.trim().toLowerCase())) return false
  return true
}

// Great-circle distance between two lat/lng points, in kilometres.
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLng = ((bLng - aLng) * Math.PI) / 180
  const la1 = (aLat * Math.PI) / 180
  const la2 = (bLat * Math.PI) / 180
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

export const NEARBY_RADII = [5, 10, 25, 50, 100] as const

// Marker colors by MSME classification (matches the legend).
export const CATEGORY_COLOR: Record<string, string> = {
  MICRO: "#16a34a",
  SMALL: "#f59e0b",
  MEDIUM: "#dc2626",
  UNCLASSIFIED: "#94a3b8",
}
export const colorOf = (p: GeoPoint) => CATEGORY_COLOR[catOf(p)] ?? CATEGORY_COLOR.UNCLASSIFIED

// 33 districts of Telangana (static — avoids depending on load coverage).
export const DISTRICTS = [
  "ADILABAD", "BHADRADRI KOTHAGUDEM", "HANUMAKONDA", "HYDERABAD", "JAGTIAL", "JANGAON",
  "JAYASHANKAR BHUPALPALLY", "JOGULAMBA GADWAL", "KAMAREDDY", "KARIMNAGAR", "KHAMMAM",
  "KUMURAM BHEEM ASIFABAD", "MAHABUBABAD", "MAHABUBNAGAR", "MANCHERIAL", "MEDAK",
  "MEDCHAL MALKAJGIRI", "MULUGU", "NAGARKURNOOL", "NALGONDA", "NARAYANPET", "NIRMAL",
  "NIZAMABAD", "PEDDAPALLI", "RAJANNA SIRCILLA", "RANGAREDDY", "SANGAREDDY", "SIDDIPET",
  "SURYAPET", "VIKARABAD", "WANAPARTHY", "WARANGAL", "YADADRI BHUVANAGIRI",
]

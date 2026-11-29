import type { GeoPoint } from "./api/geo"

export interface MapFilters {
  invest: Set<string> // bucket keys (OR)
  district: Set<string>
  sector: Set<string>
  category: Set<string> // MICRO | SMALL | MEDIUM | UNCLASSIFIED
  status: Set<string> // WORKING | CLOSED | OTHER
  pollution: Set<string> // Green | Orange | White | Red | Unclassified
  social: Set<string>
  women: "all" | "yes" | "no"
  exportUnit: "all" | "yes" | "no"
  dataSource: Set<string>
  q: string
}

export const emptyFilters = (): MapFilters => ({
  invest: new Set(),
  district: new Set(),
  sector: new Set(),
  category: new Set(),
  status: new Set(),
  pollution: new Set(),
  social: new Set(),
  women: "all",
  exportUnit: "all",
  dataSource: new Set(),
  q: "",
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
  if (f.women !== "all" && (f.women === "yes") !== (p.women === true)) return false
  if (f.exportUnit !== "all" && (f.exportUnit === "yes") !== (p.exportUnit === true)) return false
  if (f.dataSource.size && !f.dataSource.has(p.dataSource || "Unknown")) return false
  if (f.q.trim()) {
    const q = f.q.trim().toLowerCase()
    const hay = `${p.name} ${p.product} ${p.rawMaterial} ${p.entrepreneur}`.toLowerCase()
    if (!hay.includes(q)) return false
  }
  return true
}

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

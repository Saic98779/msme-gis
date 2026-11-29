import { api } from "./client"
import type { ApiResponse } from "../types"

function arr(raw: unknown): string[] {
  const payload = (raw as ApiResponse)?.data ?? raw
  if (Array.isArray(payload)) {
    return payload
      .map((x) => (typeof x === "string" ? x : (x?.name ?? x?.districtName ?? x?.mandalName ?? x?.villageName ?? "")))
      .filter(Boolean)
  }
  return []
}

export async function getDistricts(): Promise<string[]> {
  return arr(await api("/districts", { auth: true }))
}

export async function getMandals(district: string): Promise<string[]> {
  return arr(await api(`/mandals/${encodeURIComponent(district)}`))
}

export async function getVillages(district: string, mandal: string): Promise<string[]> {
  return arr(await api(`/villages/${encodeURIComponent(district)}/${encodeURIComponent(mandal)}`))
}

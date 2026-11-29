import { api } from "./client"
import type { AddressParseResult, ApiResponse } from "../types"

/**
 * GET /address/parse — detect mandal & village from a free-text address.
 * Requires the district. Returns resolved values plus, when ambiguous,
 * multipleMandals / multipleVillages candidate lists.
 */
export async function parseAddress(district: string, address: string): Promise<AddressParseResult> {
  const raw = await api<ApiResponse<AddressParseResult> | AddressParseResult>("/address/parse", {
    query: { district, address },
  })
  // tolerate both bare result and ApiResponse-wrapped
  const maybe = raw as ApiResponse<AddressParseResult>
  return (maybe?.data as AddressParseResult) ?? (raw as AddressParseResult)
}

/** Build an address string from the MSME unit's own address fields. */
export function composeAddress(parts: Array<string | undefined>): string {
  return parts
    .map((p) => (p ?? "").trim())
    .filter((p) => p && p.toLowerCase() !== "null")
    .join(", ")
}

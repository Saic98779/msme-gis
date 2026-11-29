// Thin fetch wrapper. All calls go through the same-origin proxy (/msme-api/*),
// which next.config.mjs rewrites to the real upstream — so no CORS in the browser.

export const API_BASE = "/msme-api"
const TOKEN_KEY = "gis_msme_token"

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null) {
  if (typeof window === "undefined") return
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

interface ApiOpts {
  method?: string
  body?: unknown
  /** append query params */
  query?: Record<string, string | number | undefined | null>
  auth?: boolean
  signal?: AbortSignal
}

export async function api<T = unknown>(path: string, opts: ApiOpts = {}): Promise<T> {
  const { method = "GET", body, query, auth = true, signal } = opts
  const url = new URL(API_BASE + path, typeof window !== "undefined" ? window.location.origin : "http://localhost")
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v))
    }
  }

  const headers: Record<string, string> = { Accept: "application/json" }
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (auth) {
    const t = getToken()
    if (t) headers["Authorization"] = `Bearer ${t}`
  }

  let res: Response
  try {
    res = await fetch(url.pathname + url.search, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (e) {
    throw new ApiError("Network error — could not reach the MSME API.", 0)
  }

  const text = await res.text()
  let parsed: unknown = undefined
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = text
    }
  }

  if (!res.ok) {
    const msg =
      (parsed && typeof parsed === "object" && "message" in parsed && (parsed as any).message) ||
      (typeof parsed === "string" && parsed) ||
      `Request failed (${res.status})`
    throw new ApiError(String(msg), res.status)
  }

  return parsed as T
}

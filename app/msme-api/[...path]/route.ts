import { type NextRequest } from "next/server"

// Server-side proxy to the MSME API.
// - Strips the browser Origin/Referer so the upstream Spring CORS filter does
//   not reject us with "Invalid CORS request".
// - Forwards the Authorization bearer token from the client.
// Client calls /msme-api/<path>; we forward to <API_ORIGIN>/<path>.

const API_ORIGIN = process.env.MSME_API_ORIGIN || "https://api.msme.metaversedu.in/msme"

export const dynamic = "force-dynamic"

async function handler(req: NextRequest, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params
  const search = req.nextUrl.search
  const target = `${API_ORIGIN}/${(path ?? []).map(encodeURIComponent).join("/")}${search}`

  const headers = new Headers()
  headers.set("Accept", req.headers.get("accept") || "application/json")
  const auth = req.headers.get("authorization")
  if (auth) headers.set("Authorization", auth)
  const ct = req.headers.get("content-type")
  if (ct) headers.set("Content-Type", ct)

  const hasBody = req.method !== "GET" && req.method !== "HEAD"
  const body = hasBody ? await req.arrayBuffer() : undefined

  let upstream: Response
  try {
    upstream = await fetch(target, {
      method: req.method,
      headers,
      body: body && body.byteLength ? body : undefined,
      redirect: "manual",
    })
  } catch {
    return new Response(JSON.stringify({ message: "Upstream MSME API unreachable", success: false }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    })
  }

  const respHeaders = new Headers()
  const upCt = upstream.headers.get("content-type")
  if (upCt) respHeaders.set("Content-Type", upCt)
  const payload = await upstream.arrayBuffer()
  return new Response(payload, { status: upstream.status, headers: respHeaders })
}

export const GET = handler
export const POST = handler
export const PUT = handler
export const PATCH = handler
export const DELETE = handler

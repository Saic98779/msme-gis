import { Badge } from "@/components/ui/primitives"

export function StatusBadge({ status }: { status?: string }) {
  const s = (status || "").toLowerCase()
  let tone: "success" | "warning" | "muted" | "primary" | "danger" = "muted"
  if (s.includes("complet") || s.includes("approv") || s.includes("verifi")) tone = "success"
  else if (s.includes("pending") || s.includes("progress") || s.includes("draft")) tone = "warning"
  else if (s.includes("reject") || s.includes("duplicate")) tone = "danger"
  else if (s) tone = "primary"
  return <Badge tone={tone}>{status || "—"}</Badge>
}

export function ConfidencePill({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const tone = pct >= 85 ? "danger" : pct >= 65 ? "warning" : "muted"
  return <Badge tone={tone}>{pct}% match</Badge>
}

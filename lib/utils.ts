import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Normalize a value for equality/empty comparison in the merge UI. */
export function norm(v: unknown): string {
  if (v === null || v === undefined) return ""
  return String(v).trim()
}

export function isEmpty(v: unknown): boolean {
  return norm(v) === "" || norm(v).toLowerCase() === "null"
}

export function initials(name?: string): string {
  if (!name) return "U"
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

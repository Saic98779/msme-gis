"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Building2, Copy, LayoutGrid, MapPin, Table2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { ReactNode } from "react"

const NAV = [
  { href: "/map", label: "Map", icon: MapPin },
  { href: "/msme", label: "All MSMEs", icon: Table2 },
  { href: "/duplicates", label: "Duplicates", icon: Copy },
]

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
        <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4 font-semibold">
          <div className="grid size-8 place-items-center rounded-lg bg-sidebar-primary/20">
            <Building2 className="size-4 text-sidebar-primary" />
          </div>
          <div className="leading-tight">
            <div className="text-sm">GIS Telangana</div>
            <div className="text-[10px] font-normal text-sidebar-muted">MSME Portal</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
            Workspace
          </p>
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/")
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-foreground"
                    : "text-sidebar-muted hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
                )}
              >
                <item.icon className={cn("size-4", active && "text-sidebar-primary")} />
                {item.label}
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-sidebar-border p-3">
          <div className="px-2 py-1 text-[10px] text-sidebar-muted">Internal use only · GIS Telangana</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* mobile top bar */}
        <header className="flex h-12 items-center gap-3 border-b bg-card px-4 md:hidden">
          <LayoutGrid className="size-4 text-primary" />
          <span className="text-sm font-semibold">GIS MSME</span>
          <div className="ml-auto flex gap-3">
            {NAV.map((n) => (
              <Link key={n.href} href={n.href} className="text-xs text-muted-foreground">
                {n.label}
              </Link>
            ))}
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}

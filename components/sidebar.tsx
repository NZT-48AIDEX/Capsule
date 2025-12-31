"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { LayoutDashboard, Camera, Search, Clock, Settings, BookOpen, Calendar, ChevronDown, ChevronRight, FolderKanban } from "lucide-react"
import { cn } from "@/lib/utils"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Capture", href: "/capture", icon: Camera },
  { name: "Search", href: "/search", icon: Search },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "Timeline", href: "/timeline", icon: Clock },
  { name: "Settings", href: "/settings", icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [isReviewOpen, setIsReviewOpen] = React.useState(
    pathname === "/review" || pathname === "/weekly"
  )

  const isReviewActive = pathname === "/review" || pathname === "/weekly"
  const isDailyReviewActive = pathname === "/review"
  const isWeeklyReviewActive = pathname === "/weekly"

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 border-r border-border bg-background/50 backdrop-blur-sm">
      <div className="flex h-full flex-col p-6">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold tracking-tight">Capsule</h1>
        </div>
        <nav className="flex-1 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                <Icon className="size-5" />
                <span>{item.name}</span>
              </Link>
            )
          })}

          {/* Review Collapsible Group */}
          <Collapsible open={isReviewOpen} onOpenChange={setIsReviewOpen}>
            <div className="space-y-1">
              <CollapsibleTrigger asChild>
                <Link
                  href="/review"
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    isReviewActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  <BookOpen className="size-5" />
                  <span className="flex-1 text-left">Review</span>
                  {isReviewOpen ? (
                    <ChevronDown className="size-4" />
                  ) : (
                    <ChevronRight className="size-4" />
                  )}
                </Link>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-1 pl-4">
                <Link
                  href="/review"
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    isDailyReviewActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  <BookOpen className="size-4" />
                  <span>Daily Review</span>
                </Link>
                <Link
                  href="/weekly"
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors",
                    isWeeklyReviewActive
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  )}
                >
                  <Calendar className="size-4" />
                  <span>Weekly Review</span>
                </Link>
              </CollapsibleContent>
            </div>
          </Collapsible>
        </nav>
      </div>
    </aside>
  )
}


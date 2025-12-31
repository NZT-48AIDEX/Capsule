"use client"

import * as React from "react"
import { format, parseISO, isToday, isYesterday } from "date-fns"
import { ChevronDown, ChevronUp, BookOpen } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EntryCard } from "./entry-card"
import { cn } from "@/lib/utils"

import { EntryType } from "@prisma/client"

interface Entry {
  id: string
  type: EntryType
  title: string | null
  content: string | null
  url: string | null
  sourceApp?: string | null
  mood?: string | null
  energy?: number | null
  dayKey?: string
  createdAt: Date
  updatedAt?: Date
  isDone?: boolean
  doneAt?: Date | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface TimelineDaySectionProps {
  dayKey: string
  entries: Entry[]
  defaultExpanded?: boolean
  onToggle?: (dayKey: string, expanded: boolean) => void
  onEntryClick?: (entry: Entry) => void
  onTaskToggle?: (entry: Entry) => void
}

export function TimelineDaySection({
  dayKey,
  entries,
  defaultExpanded = false,
  onToggle,
  onEntryClick,
  onTaskToggle,
}: TimelineDaySectionProps) {
  const [isExpanded, setIsExpanded] = React.useState(defaultExpanded)

  const date = parseISO(dayKey)
  const isTodayDate = isToday(date)
  const isYesterdayDate = isYesterday(date)

  let dateLabel: string
  if (isTodayDate) {
    dateLabel = "Today"
  } else if (isYesterdayDate) {
    dateLabel = "Yesterday"
  } else {
    dateLabel = format(date, "EEEE, MMMM d, yyyy")
  }

  const handleToggle = () => {
    const newExpanded = !isExpanded
    setIsExpanded(newExpanded)
    onToggle?.(dayKey, newExpanded)
  }

  // Check if this day has a reflection
  const hasReflection = entries.some((entry) => entry.type === EntryType.REFLECTION)

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {/* Day Header */}
      <button
        onClick={handleToggle}
        className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            {isExpanded ? (
              <ChevronDown className="size-4 text-muted-foreground" />
            ) : (
              <ChevronUp className="size-4 text-muted-foreground" />
            )}
          </div>
          <div className="flex items-center gap-2">
            <div>
              <h2 className="font-semibold text-base">{dateLabel}</h2>
              <p className="text-sm text-muted-foreground">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </p>
            </div>
            {hasReflection && (
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                <BookOpen className="size-3" />
                Review
              </span>
            )}
          </div>
        </div>
        <div className="text-sm text-muted-foreground">
          {format(date, "MMM d")}
        </div>
      </button>

      {/* Day Content */}
      <div
        className={cn(
          "transition-all duration-300 ease-in-out overflow-hidden",
          isExpanded ? "max-h-[10000px] opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="p-4 pt-0 space-y-4">
          {entries.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No entries for this day
            </div>
          ) : (
            entries.map((entry, index) => {
              const isWeeklyReflection = entry.type === EntryType.WEEKLY_REFLECTION
              const prevEntry = index > 0 ? entries[index - 1] : null
              const showWeekMarker = isWeeklyReflection && prevEntry?.type !== EntryType.WEEKLY_REFLECTION

              return (
                <React.Fragment key={entry.id}>
                  {showWeekMarker && (
                    <div className="relative my-4">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-dashed border-muted-foreground/30"></div>
                      </div>
                      <div className="relative flex justify-center">
                        <span className="bg-card px-3 text-xs font-medium text-muted-foreground">
                          Week Review
                        </span>
                      </div>
                    </div>
                  )}
                  <EntryCard
                    entry={entry as any}
                    onClick={onEntryClick}
                    onTaskToggle={onTaskToggle}
                  />
                </React.Fragment>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}


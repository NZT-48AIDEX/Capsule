"use client"

import * as React from "react"
import { getTimelineDays, getDayEntries } from "@/app/actions/timeline"
import { TimelineDaySection } from "./timeline-day-section"
import { EntryDetailDrawer } from "./entry-detail-drawer"
import { EmptyState } from "./empty-state"
import { Skeleton } from "./ui/skeleton"
import { Button } from "@/components/ui/button"
import { Loader2, Clock } from "lucide-react"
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

interface Day {
  dayKey: string
  entries: Entry[]
}

interface TimelineFeedProps {
  initialDays: Day[]
  initialHasMore: boolean
}

export function TimelineFeed({ initialDays, initialHasMore }: TimelineFeedProps) {
  const [days, setDays] = React.useState<Day[]>(initialDays)
  const [hasMore, setHasMore] = React.useState(initialHasMore)
  const [isLoading, setIsLoading] = React.useState(false)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [expandedDays, setExpandedDays] = React.useState<Set<string>>(() => {
    // Default: last 7 days expanded
    const expanded = new Set<string>()
    initialDays.slice(0, 7).forEach((day) => {
      expanded.add(day.dayKey)
    })
    return expanded
  })

  const handleToggle = React.useCallback((dayKey: string, expanded: boolean) => {
    setExpandedDays((prev) => {
      const next = new Set(prev)
      if (expanded) {
        next.add(dayKey)
      } else {
        next.delete(dayKey)
      }
      return next
    })
  }, [])

  const handleLoadMore = React.useCallback(async () => {
    if (isLoading || !hasMore) return

    setIsLoading(true)
    const lastDayKey = days[days.length - 1]?.dayKey
    const result = await getTimelineDays(7, lastDayKey)

    if (result.success) {
      setDays((prev) => [...prev, ...result.days])
      setHasMore(result.hasMore)
    }
    setIsLoading(false)
  }, [days, hasMore, isLoading])

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
    // Update in days
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        entries: day.entries.map((e) =>
          e.id === updatedEntry.id ? updatedEntry : e
        ),
      }))
    )
  }

  const handleTaskToggle = (updatedEntry: Entry) => {
    setSelectedEntry((prev) => (prev?.id === updatedEntry.id ? updatedEntry : prev))
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        entries: day.entries.map((e) =>
          e.id === updatedEntry.id ? updatedEntry : e
        ),
      }))
    )
  }

  const handleEntryDeleted = (entryId: string) => {
    // Remove from days
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        entries: day.entries.filter((e) => e.id !== entryId),
      })).filter((day) => day.entries.length > 0)
    )
    setSelectedEntry(null)
    setIsDrawerOpen(false)
  }

  return (
    <div className="space-y-4">
      {days.map((day) => (
        <TimelineDaySection
          key={day.dayKey}
          dayKey={day.dayKey}
          entries={day.entries}
          defaultExpanded={expandedDays.has(day.dayKey)}
          onToggle={handleToggle}
          onEntryClick={handleEntryClick}
          onTaskToggle={handleTaskToggle}
        />
      ))}

      {hasMore && (
        <div className="flex justify-center pt-4">
          <Button
            variant="outline"
            onClick={handleLoadMore}
            disabled={isLoading}
            className="gap-2"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Loading...
              </>
            ) : (
              "Load more days"
            )}
          </Button>
        </div>
      )}

      {!hasMore && days.length > 0 && (
        <div className="py-8 text-center text-sm text-muted-foreground">
          No more days to load
        </div>
      )}

      {/* Entry Detail Drawer */}
      <EntryDetailDrawer
        entry={selectedEntry}
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onEntryUpdated={handleEntryUpdated}
        onEntryDeleted={handleEntryDeleted}
        onEntryClick={handleEntryClick}
      />
    </div>
  )
}


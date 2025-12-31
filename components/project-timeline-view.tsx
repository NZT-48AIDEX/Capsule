"use client"

import * as React from "react"
import { getProjectEntries } from "@/app/actions/projects"
import { TimelineDaySection } from "@/components/timeline-day-section"
import { EntryDetailDrawer } from "@/components/entry-detail-drawer"
import { Skeleton } from "@/components/ui/skeleton"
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
  dayKey: string
  createdAt: Date
  updatedAt?: Date
  isDone?: boolean
  doneAt?: Date | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface ProjectTimelineViewProps {
  projectId: string
}

export function ProjectTimelineView({ projectId }: ProjectTimelineViewProps) {
  const [days, setDays] = React.useState<Array<{ dayKey: string; entries: Entry[] }>>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [expandedDays, setExpandedDays] = React.useState<Set<string>>(new Set())

  React.useEffect(() => {
    loadEntries()
  }, [projectId])

  const loadEntries = async () => {
    setIsLoading(true)
    const result = await getProjectEntries(projectId)
    if (result.success) {
      setDays(result.days)
      // Expand first 7 days by default
      const expanded = new Set<string>()
      result.days.slice(0, 7).forEach((day) => {
        expanded.add(day.dayKey)
      })
      setExpandedDays(expanded)
    }
    setIsLoading(false)
  }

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

  const handleEntryDeleted = (entryId: string) => {
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        entries: day.entries.filter((e) => e.id !== entryId),
      }))
    )
    if (selectedEntry?.id === entryId) {
      setSelectedEntry(null)
      setIsDrawerOpen(false)
    }
  }

  const handleTaskToggle = (updatedEntry: Entry) => {
    setDays((prev) =>
      prev.map((day) => ({
        ...day,
        entries: day.entries.map((e) =>
          e.id === updatedEntry.id ? updatedEntry : e
        ),
      }))
    )
    if (selectedEntry?.id === updatedEntry.id) {
      setSelectedEntry(updatedEntry)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 w-full rounded-xl" />
        ))}
      </div>
    )
  }

  if (days.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <p className="text-muted-foreground">No entries in this project yet.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {days.map((day) => (
        <TimelineDaySection
          key={day.dayKey}
          dayKey={day.dayKey}
          entries={day.entries as any}
          defaultExpanded={expandedDays.has(day.dayKey)}
          onToggle={handleToggle}
          onEntryClick={handleEntryClick}
          onTaskToggle={handleTaskToggle}
        />
      ))}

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


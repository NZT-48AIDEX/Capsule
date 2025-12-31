"use client"

import * as React from "react"
import { getTodayEntries } from "@/app/actions/dashboard"
import { EntryType } from "@prisma/client"
import { DashboardFilters } from "./dashboard-filters"
import { EntryCard } from "./entry-card"
import { EntryDetailDrawer } from "./entry-detail-drawer"
import { EmptyState } from "./empty-state"
import { Skeleton } from "./ui/skeleton"
import { ChevronDown, ChevronUp, FileText } from "lucide-react"
import { cn } from "@/lib/utils"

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

interface Tag {
  id: string
  name: string
  color: string | null
}

interface Person {
  id: string
  name: string
}

interface TodayDashboardProps {
  initialEntries: Entry[]
  tags: Tag[]
  people: Person[]
}

export function TodayDashboard({
  initialEntries,
  tags,
  people,
}: TodayDashboardProps) {
  const [entries, setEntries] = React.useState<Entry[]>(initialEntries)
  const [isLoading, setIsLoading] = React.useState(false)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [filters, setFilters] = React.useState<{
    type?: EntryType
    tagId?: string
    personId?: string
  }>({})

  const handleFiltersChange = React.useCallback(
    async (newFilters: { type?: EntryType; tagId?: string; personId?: string }) => {
      setFilters(newFilters)
      setIsLoading(true)

      const result = await getTodayEntries(newFilters)
      if (result.success) {
        setEntries(result.entries as Entry[])
      }
      setIsLoading(false)
    },
    []
  )

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
    // Update in entries list
    setEntries((prev) =>
      prev.map((e) => (e.id === updatedEntry.id ? updatedEntry : e))
    )
  }

  const handleEntryDeleted = (entryId: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== entryId))
    setSelectedEntry(null)
    setIsDrawerOpen(false)
  }

  const handleTaskToggle = (updatedEntry: Entry) => {
    setSelectedEntry((prev) => (prev?.id === updatedEntry.id ? updatedEntry : prev))
    setEntries((prev) =>
      prev.map((e) => (e.id === updatedEntry.id ? updatedEntry : e))
    )
  }

  // Separate tasks from other entries
  const tasks = entries.filter((e) => e.type === EntryType.TASK)
  const completedTasks = tasks.filter((t) => t.isDone)
  const incompleteTasks = tasks.filter((t) => !t.isDone)
  const nonTasks = entries.filter((e) => e.type !== EntryType.TASK)

  const [showCompleted, setShowCompleted] = React.useState(false)

  return (
    <div className="space-y-6">
      {/* Filters */}
      <DashboardFilters
        tags={tags}
        people={people}
        onFiltersChange={handleFiltersChange}
      />

      {/* Entries Feed */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-border bg-card p-6">
              <Skeleton className="h-6 w-3/4 mb-4" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ))}
        </div>
      ) : entries.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            Object.keys(filters).length > 0
              ? "No entries match your filters"
              : "No entries for today yet"
          }
          description={
            Object.keys(filters).length > 0
              ? "Try adjusting your filters to see more entries."
              : "Start capturing your thoughts, ideas, and notes."
          }
          action={
            Object.keys(filters).length === 0
              ? {
                  label: "Create Entry",
                  onClick: () => window.location.href = "/capture",
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Incomplete Tasks */}
          {incompleteTasks.length > 0 && (
            <div className="space-y-4">
              {incompleteTasks.map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  onClick={handleEntryClick}
                  onTaskToggle={handleTaskToggle}
                />
              ))}
            </div>
          )}

          {/* Non-Task Entries */}
          {nonTasks.map((entry) => (
            <EntryCard
              key={entry.id}
              entry={entry}
              onClick={handleEntryClick}
              onTaskToggle={handleTaskToggle}
            />
          ))}

          {/* Completed Tasks Section */}
          {completedTasks.length > 0 && (
            <div className="rounded-2xl border border-border bg-card overflow-hidden">
              <button
                onClick={() => setShowCompleted(!showCompleted)}
                className="w-full flex items-center justify-between p-4 hover:bg-accent/50 transition-colors text-left"
              >
                <div className="flex items-center gap-2">
                  {showCompleted ? (
                    <ChevronDown className="size-4 text-muted-foreground" />
                  ) : (
                    <ChevronUp className="size-4 text-muted-foreground" />
                  )}
                  <span className="font-semibold">
                    Completed ({completedTasks.length})
                  </span>
                </div>
              </button>
              <div
                className={cn(
                  "transition-all duration-300 ease-in-out overflow-hidden",
                  showCompleted ? "max-h-[10000px] opacity-100" : "max-h-0 opacity-0"
                )}
              >
                <div className="p-4 pt-0 space-y-4">
                  {completedTasks.map((entry) => (
                    <EntryCard
                      key={entry.id}
                      entry={entry}
                      onClick={handleEntryClick}
                      onTaskToggle={handleTaskToggle}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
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


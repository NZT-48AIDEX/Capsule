"use client"

import * as React from "react"
import { getOpenTasks } from "@/app/actions/tasks"
import { EntryType } from "@prisma/client"
import { EntryCard } from "./entry-card"
import { EntryDetailDrawer } from "./entry-detail-drawer"
import { EmptyState } from "./empty-state"
import { Skeleton } from "./ui/skeleton"
import { Loader2, CheckSquare } from "lucide-react"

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

interface OpenLoopsProps {
  onEntryClick?: (entry: Entry) => void
  onTaskToggle?: (entry: Entry) => void
}

export function OpenLoops({ onEntryClick, onTaskToggle }: OpenLoopsProps) {
  const [tasks, setTasks] = React.useState<Entry[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)

  React.useEffect(() => {
    loadTasks()
  }, [])

  // Refresh when window regains focus
  React.useEffect(() => {
    const handleFocus = () => {
      loadTasks()
    }
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [])

  const loadTasks = async () => {
    setIsLoading(true)
    const result = await getOpenTasks(14)
    if (result.success) {
      setTasks(result.tasks as Entry[])
    }
    setIsLoading(false)
  }

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
    onEntryClick?.(entry)
  }

  const handleTaskToggle = (updatedEntry: Entry) => {
    // Remove from open loops if completed
    if (updatedEntry.isDone) {
      setTasks((prev) => prev.filter((t) => t.id !== updatedEntry.id))
    } else {
      setTasks((prev) =>
        prev.map((t) => (t.id === updatedEntry.id ? updatedEntry : t))
      )
    }
    onTaskToggle?.(updatedEntry)
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
    setTasks((prev) =>
      prev.map((t) => (t.id === updatedEntry.id ? updatedEntry : t))
    )
  }

  const handleEntryDeleted = (entryId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== entryId))
    setSelectedEntry(null)
    setIsDrawerOpen(false)
  }

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Open Loops</h2>
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-lg" />
          ))}
        </div>
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Open Loops</h2>
        <EmptyState
          icon={CheckSquare}
          title="All caught up!"
          description="No incomplete tasks from the last 14 days."
        />
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <h2 className="mb-4 text-lg font-semibold">Open Loops</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        {tasks.length} incomplete {tasks.length === 1 ? "task" : "tasks"} from the last 14 days
      </p>
      <div className="space-y-3">
        {tasks.map((task) => (
          <EntryCard
            key={task.id}
            entry={task}
            onClick={handleEntryClick}
            onTaskToggle={handleTaskToggle}
          />
        ))}
      </div>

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


"use client"

import * as React from "react"
import { getProjectOpenTasks } from "@/app/actions/projects"
import { EntryCard } from "@/components/entry-card"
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
  dayKey?: string
  createdAt: Date
  updatedAt?: Date
  isDone?: boolean
  doneAt?: Date | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface ProjectOpenLoopsViewProps {
  projectId: string
}

export function ProjectOpenLoopsView({ projectId }: ProjectOpenLoopsViewProps) {
  const [tasks, setTasks] = React.useState<Entry[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)

  React.useEffect(() => {
    loadTasks()
  }, [projectId])

  const loadTasks = async () => {
    setIsLoading(true)
    const result = await getProjectOpenTasks(projectId)
    if (result.success) {
      setTasks(result.tasks as Entry[])
    }
    setIsLoading(false)
  }

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
  }

  const handleTaskToggle = (updatedEntry: Entry) => {
    // Remove from list if completed
    if (updatedEntry.isDone) {
      setTasks((prev) => prev.filter((t) => t.id !== updatedEntry.id))
    } else {
      setTasks((prev) =>
        prev.map((t) => (t.id === updatedEntry.id ? updatedEntry : t))
      )
    }
    if (selectedEntry?.id === updatedEntry.id) {
      setSelectedEntry(updatedEntry)
    }
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
    setTasks((prev) =>
      prev.map((t) => (t.id === updatedEntry.id ? updatedEntry : t))
    )
  }

  const handleEntryDeleted = (entryId: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== entryId))
    if (selectedEntry?.id === entryId) {
      setSelectedEntry(null)
      setIsDrawerOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <p className="text-muted-foreground">No open tasks in this project.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {tasks.map((task) => (
        <EntryCard
          key={task.id}
          entry={task as any}
          onClick={handleEntryClick}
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


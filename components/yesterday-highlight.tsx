"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { Sparkles, Quote } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { EntryDetailDrawer } from "@/components/entry-detail-drawer"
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

interface YesterdayHighlightProps {
  reflection: Entry | null
  highlight: string | null
}

export function YesterdayHighlight({ reflection, highlight }: YesterdayHighlightProps) {
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)

  const handleClick = () => {
    if (reflection) {
      setSelectedEntry(reflection)
      setIsDrawerOpen(true)
    }
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
  }

  const handleEntryDeleted = () => {
    setSelectedEntry(null)
    setIsDrawerOpen(false)
  }

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
  }

  if (!reflection || !highlight) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="size-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Yesterday's Highlight</h2>
        </div>
        <EmptyState
          icon={Quote}
          title="No highlights yet"
          description="Complete a daily review to see highlights here."
        />
      </div>
    )
  }

  return (
    <>
      <div
        onClick={handleClick}
        className={cn(
          "rounded-2xl border border-border bg-card p-6 cursor-pointer",
          "hover:bg-accent/50 transition-colors"
        )}
      >
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="size-5 text-muted-foreground" />
          <h2 className="text-lg font-semibold">Yesterday's Highlight</h2>
        </div>
        <div className="pl-4 border-l-4 border-primary/30">
          <p className="text-lg leading-relaxed text-foreground italic">
            "{highlight}"
          </p>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Click to view full reflection
        </p>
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
    </>
  )
}


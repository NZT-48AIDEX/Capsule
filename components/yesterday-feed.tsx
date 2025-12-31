"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { formatDistanceToNow } from "date-fns"
import { FileText, Link as LinkIcon, Camera, Mic, CheckSquare, ChevronDown, ChevronUp, BookOpen, Calendar } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Link from "next/link"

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

interface YesterdayFeedProps {
  entries: Entry[]
  yesterdayKey: string
  onSelectionChange?: (selectedIds: string[]) => void
  initialSelectedIds?: string[]
}

const typeIcons = {
  NOTE: FileText,
  LINK: LinkIcon,
  SCREENSHOT: Camera,
  VOICE: Mic,
  TASK: CheckSquare,
  REFLECTION: BookOpen,
  WEEKLY_REFLECTION: Calendar,
}

const typeLabels = {
  NOTE: "Note",
  LINK: "Link",
  SCREENSHOT: "Screenshot",
  VOICE: "Voice",
  TASK: "Task",
  REFLECTION: "Reflection",
  WEEKLY_REFLECTION: "Weekly Review",
}

const typeColors = {
  NOTE: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  LINK: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  SCREENSHOT: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  VOICE: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
  TASK: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  REFLECTION: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/20",
  WEEKLY_REFLECTION: "bg-teal-500/10 text-teal-700 dark:text-teal-400 border-teal-500/20",
}

function EntryItem({ 
  entry, 
  isSelected, 
  onToggleSelect,
  isExpanded,
  onToggleExpand 
}: {
  entry: Entry
  isSelected: boolean
  onToggleSelect: () => void
  isExpanded: boolean
  onToggleExpand: () => void
}) {
  const Icon = typeIcons[entry.type] || FileText
  const typeLabel = typeLabels[entry.type] || "Entry"
  const typeColor = typeColors[entry.type] || typeColors.NOTE
  const isTask = entry.type === EntryType.TASK
  const isDone = entry.isDone || false

  const displayTitle = entry.title || `Untitled ${typeLabel}`
  const hasContent = !!entry.content
  const contentPreview = entry.content
    ? entry.content.length > 150
      ? entry.content.substring(0, 150) + "..."
      : entry.content
    : null


  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-4 transition-colors",
        isSelected && "border-primary bg-accent/50"
      )}
    >
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <div className="pt-1">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onToggleSelect}
            onClick={(e) => e.stopPropagation()}
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0 space-y-2">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${typeColor}`}
              >
                <Icon className="size-3" />
                {typeLabel}
              </span>
            </div>
            <time className="text-xs text-muted-foreground shrink-0">
              {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
            </time>
          </div>

          {/* Title */}
          <h3
            className={cn(
              "font-semibold text-sm leading-tight",
              isTask && isDone && "line-through text-muted-foreground"
            )}
          >
            {displayTitle}
          </h3>

          {/* Content Preview (when collapsed) */}
          {!isExpanded && contentPreview && (
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
              {contentPreview}
            </p>
          )}

          {/* Full Content (when expanded) */}
          {isExpanded && hasContent && (
            <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {entry.content}
            </div>
          )}

          {/* URL */}
          {entry.url && (
            <a
              href={entry.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline truncate max-w-full"
            >
              <LinkIcon className="size-3 shrink-0" />
              <span className="truncate">{entry.url}</span>
            </a>
          )}

          {/* Tags and People */}
          {(entry.tags.length > 0 || entry.persons.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {entry.tags.map(({ tag }) => (
                <span
                  key={tag.id}
                  className="inline-flex items-center rounded-full border border-border bg-accent px-2 py-0.5 text-xs"
                >
                  {tag.name}
                </span>
              ))}
              {entry.persons.map(({ person }) => (
                <span
                  key={person.id}
                  className="inline-flex items-center rounded-full border border-border bg-accent px-2 py-0.5 text-xs"
                >
                  @{person.name}
                </span>
              ))}
            </div>
          )}

          {/* Expand/Collapse Button */}
          {hasContent && (
            <button
              onClick={onToggleExpand}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="size-3" />
                  Show less
                </>
              ) : (
                <>
                  <ChevronDown className="size-3" />
                  Show more
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export function YesterdayFeed({ entries, yesterdayKey, onSelectionChange, initialSelectedIds }: YesterdayFeedProps) {
  // Compute default selections
  const defaultSelections = React.useMemo(() => {
    const defaults = new Set<string>()
    
    // If we have initial selected IDs from draft, use those
    if (initialSelectedIds && initialSelectedIds.length > 0) {
      initialSelectedIds.forEach((id) => defaults.add(id))
      return defaults
    }
    
    // Otherwise, use heuristic: TASK not done OR has tags/people
    entries.forEach((entry) => {
      const isTask = entry.type === EntryType.TASK
      const isDone = entry.isDone || false
      if ((isTask && !isDone) || entry.tags.length > 0 || entry.persons.length > 0) {
        defaults.add(entry.id)
      }
    })
    return defaults
  }, [entries, initialSelectedIds])

  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(defaultSelections)
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(new Set())

  // Update selectedIds when defaults change (e.g., entries loaded)
  React.useEffect(() => {
    setSelectedIds(defaultSelections)
  }, [defaultSelections])

  // Notify parent of selection changes
  React.useEffect(() => {
    const selectedArray = Array.from(selectedIds)
    onSelectionChange?.(selectedArray)
  }, [selectedIds, onSelectionChange])

  const toggleSelect = (entryId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(entryId)) {
        next.delete(entryId)
      } else {
        next.add(entryId)
      }
      return next
    })
  }

  const toggleExpand = (entryId: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(entryId)) {
        next.delete(entryId)
      } else {
        next.add(entryId)
      }
      return next
    })
  }

  if (entries.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="No entries yesterday"
        description="You didn't capture anything yesterday. Start capturing today to build your daily review habit!"
        action={{
          label: "Go to Capture",
          onClick: () => {
            window.location.href = "/capture"
          },
        }}
      />
    )
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => (
        <EntryItem
          key={entry.id}
          entry={entry}
          isSelected={selectedIds.has(entry.id)}
          onToggleSelect={() => toggleSelect(entry.id)}
          isExpanded={expandedIds.has(entry.id)}
          onToggleExpand={() => toggleExpand(entry.id)}
        />
      ))}
    </div>
  )
}



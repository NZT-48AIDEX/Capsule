"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { formatDistanceToNow } from "date-fns"
import { FileText, Link as LinkIcon, Camera, Mic, CheckSquare, BookOpen, Calendar } from "lucide-react"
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
  rawMeta?: string | null
  createdAt: Date
  updatedAt?: Date
  isDone?: boolean
  doneAt?: Date | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface SearchResultsProps {
  entries: Entry[]
  query?: string
  onEntryClick: (entry: Entry) => void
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

function highlightText(text: string, query?: string): React.ReactNode {
  if (!query || !text) return text

  const parts = text.split(new RegExp(`(${query})`, "gi"))
  return parts.map((part, i) =>
    part.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} className="bg-yellow-200 dark:bg-yellow-900/50 px-0.5 rounded">
        {part}
      </mark>
    ) : (
      part
    )
  )
}

export function SearchResults({ entries, query, onEntryClick }: SearchResultsProps) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <p className="text-muted-foreground">No results found</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {entries.map((entry) => {
        const Icon = typeIcons[entry.type] || FileText
        const typeLabel = typeLabels[entry.type] || "Entry"
        const typeColor = typeColors[entry.type] || typeColors.NOTE

        const displayTitle = entry.title || `Untitled ${typeLabel}`
        const contentPreview = entry.content
          ? entry.content.length > 200
            ? entry.content.substring(0, 200) + "..."
            : entry.content
          : null

        // Parse reviewedDayKey for REFLECTION entries
        let reviewedDayKey: string | null = null
        if (entry.type === EntryType.REFLECTION && entry.rawMeta) {
          try {
            const meta = JSON.parse(entry.rawMeta)
            reviewedDayKey = meta.reviewedDayKey || null
          } catch {
            // Invalid JSON, ignore
          }
        }

        return (
          <button
            key={entry.id}
            onClick={() => onEntryClick(entry)}
            className="w-full text-left rounded-2xl border border-border bg-card p-6 transition-colors hover:bg-accent/50 hover:border-primary/50"
          >
            <div className="flex items-start gap-4">
              <div className="flex-1 min-w-0 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium",
                        typeColor
                      )}
                    >
                      <Icon className="size-3" />
                      {typeLabel}
                    </span>
                    {reviewedDayKey && (
                      <span className="text-xs text-muted-foreground">
                        Reviewed: {reviewedDayKey}
                      </span>
                    )}
                  </div>
                  <time className="text-xs text-muted-foreground shrink-0">
                    {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
                  </time>
                </div>

                {/* Title */}
                <h3 className="font-semibold text-base leading-tight">
                  {highlightText(displayTitle, query)}
                </h3>

                {/* Content Preview */}
                {contentPreview && (
                  <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                    {highlightText(contentPreview, query)}
                  </p>
                )}

                {/* URL */}
                {entry.url && (
                  <div className="inline-flex items-center gap-1.5 text-sm text-primary truncate max-w-full">
                    <LinkIcon className="size-3 shrink-0" />
                    <span className="truncate">{highlightText(entry.url, query)}</span>
                  </div>
                )}

                {/* Tags and People */}
                {(entry.tags.length > 0 || entry.persons.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-2">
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
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}


"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { formatDistanceToNow } from "date-fns"
import { FileText, Link as LinkIcon, Camera, Mic, CheckSquare, BookOpen, Calendar } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { format, parseISO } from "date-fns"
import { Checkbox } from "@/components/ui/checkbox"
import { toggleTaskCompletion } from "@/app/actions/tasks"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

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
  projectId?: string | null
  project?: { id: string; name: string; color: string | null } | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface EntryCardProps {
  entry: Entry
  onClick?: (entry: Entry) => void
  onTaskToggle?: (entry: Entry) => void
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

export function EntryCard({ entry, onClick, onTaskToggle }: EntryCardProps) {
  const [isToggling, setIsToggling] = React.useState(false)
  const Icon = typeIcons[entry.type] || FileText
  const typeLabel = typeLabels[entry.type] || "Entry"
  const typeColor = typeColors[entry.type] || typeColors.NOTE
  const isTask = entry.type === EntryType.TASK
  const isDone = entry.isDone || false

  const displayTitle = entry.title || `Untitled ${typeLabel}`
  const contentPreview = entry.content
    ? entry.content.length > 150
      ? entry.content.substring(0, 150) + "..."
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

  // Parse weekKey, week range, and isPreview for WEEKLY_REFLECTION entries
  let weekKey: string | null = null
  let weekRange: string | null = null
  let isPreview: boolean = false
  if (entry.type === EntryType.WEEKLY_REFLECTION && entry.rawMeta) {
    try {
      const meta = JSON.parse(entry.rawMeta)
      weekKey = meta.weekKey || null
      isPreview = meta.isPreview === true
      if (meta.weekStartDayKey && meta.weekEndDayKey) {
        const start = parseISO(meta.weekStartDayKey)
        const end = parseISO(meta.weekEndDayKey)
        weekRange = `${format(start, "MMM d")}–${format(end, "MMM d")}`
      }
    } catch {
      // Invalid JSON, ignore
    }
  }

  // Extract clean first paragraph for WEEKLY_REFLECTION entries
  const getWeeklyReviewSnippet = (content: string | null): string | null => {
    if (!content) return null
    
    // Remove markdown headers (## Header)
    let text = content.replace(/^##\s+.+$/gm, "")
    
    // Split into paragraphs
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0)
    
    // Find first meaningful paragraph (not just whitespace or single characters)
    for (const para of paragraphs) {
      const cleaned = para.trim().replace(/^[-*•]\s+/gm, "").trim()
      if (cleaned.length > 20) {
        // Limit to 150 chars for preview
        return cleaned.length > 150 ? cleaned.substring(0, 150) + "..." : cleaned
      }
    }
    
    return null
  }

  const isWeeklyReview = entry.type === EntryType.WEEKLY_REFLECTION
  const weeklyReviewSnippet = isWeeklyReview ? getWeeklyReviewSnippet(entry.content) : null
  const displayContentPreview = isWeeklyReview ? weeklyReviewSnippet : contentPreview

  const handleCheckboxChange = async (checked: boolean) => {
    if (!isTask || isToggling) return

    setIsToggling(true)
    const result = await toggleTaskCompletion(entry.id, checked)

    if (result.success && result.entry) {
      onTaskToggle?.(result.entry as Entry)
    } else {
      toast.error("Failed to update task")
    }
    setIsToggling(false)
  }

  const Component = onClick ? "button" : "div"
  const props = onClick
    ? {
        onClick: () => onClick(entry),
        className: "w-full text-left",
      }
    : {}

  return (
    <Component
      {...props}
      className={cn(
        "rounded-2xl border border-border bg-card p-6 transition-colors hover:bg-accent/50 hover:border-primary/50",
        onClick && "cursor-pointer",
        isTask && isDone && "opacity-60"
      )}
    >
      <div className="flex items-start gap-4">
        {/* Checkbox for tasks */}
        {isTask && (
          <div className="pt-1">
            <Checkbox
              checked={isDone}
              onCheckedChange={handleCheckboxChange}
              disabled={isToggling}
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        )}
        <div className="flex-1 min-w-0 space-y-3">
          {/* Header with type badge and time */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              {isWeeklyReview ? (
                <>
                  <Badge variant="secondary" className="gap-1.5">
                    <Icon className="size-3" />
                    Weekly Review
                  </Badge>
                  {weekKey && weekRange && (
                    <span className="text-xs text-muted-foreground">
                      {weekKey} ({weekRange})
                    </span>
                  )}
                  {isPreview && (
                    <Badge variant="outline" className="text-xs px-1.5 py-0.5">
                      Preview
                    </Badge>
                  )}
                </>
              ) : (
                <>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${typeColor}`}
                  >
                    <Icon className="size-3" />
                    {typeLabel}
                  </span>
                  {reviewedDayKey && (
                    <span className="text-xs text-muted-foreground">
                      Reviewed: {reviewedDayKey}
                    </span>
                  )}
                </>
              )}
            </div>
            <time className="text-xs text-muted-foreground shrink-0">
              {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
            </time>
          </div>

          {/* Title */}
          <h3
            className={cn(
              "font-semibold text-base leading-tight",
              isTask && isDone && "line-through text-muted-foreground"
            )}
          >
            {displayTitle}
          </h3>

          {/* Content Preview */}
          {displayContentPreview && (
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
              {displayContentPreview}
            </p>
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

          {/* Project, Tags and People */}
          {(entry.project || entry.tags.length > 0 || entry.persons.length > 0) && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {entry.project && (
                <span
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-accent px-2 py-0.5 text-xs"
                >
                  <div
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: entry.project.color || "#3b82f6" }}
                  />
                  {entry.project.name}
                </span>
              )}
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
    </Component>
  )
}


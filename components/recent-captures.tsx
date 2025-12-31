"use client"

import * as React from "react"
import { getRecentEntries } from "@/app/actions/entries"
import { EntryType } from "@prisma/client"
import { formatDistanceToNow } from "date-fns"
import { FileText, Link as LinkIcon, Camera, Mic, CheckSquare, BookOpen, Calendar } from "lucide-react"

interface Entry {
  id: string
  type: EntryType
  title: string | null
  content: string | null
  url: string | null
  createdAt: Date
  projectId?: string | null
  project?: { id: string; name: string; color: string | null } | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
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

export function RecentCaptures() {
  const [entries, setEntries] = React.useState<Entry[]>([])
  const [isLoading, setIsLoading] = React.useState(true)

  const loadEntries = React.useCallback(async () => {
    setIsLoading(true)
    const result = await getRecentEntries(10)
    if (result.success) {
      setEntries(result.entries as Entry[])
    }
    setIsLoading(false)
  }, [])

  React.useEffect(() => {
    loadEntries()
  }, [loadEntries])

  // Refresh when window regains focus (optimistic update)
  React.useEffect(() => {
    const handleFocus = () => {
      loadEntries()
    }
    window.addEventListener("focus", handleFocus)
    return () => window.removeEventListener("focus", handleFocus)
  }, [loadEntries])

  // Expose refresh function via custom event
  React.useEffect(() => {
    const handleRefresh = () => {
      loadEntries()
    }
    window.addEventListener("refresh-captures", handleRefresh)
    return () => window.removeEventListener("refresh-captures", handleRefresh)
  }, [loadEntries])

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6">
        <h2 className="mb-4 text-lg font-semibold">Recent Captures</h2>
        {isLoading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
        ) : entries.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">
            No captures yet
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map((entry) => {
              const Icon = typeIcons[entry.type] || FileText
              return (
                <div
                  key={entry.id}
                  className="rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/50"
                >
                  <div className="flex items-start gap-3">
                    <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                    <div className="flex-1 min-w-0 space-y-1">
                      {entry.title && (
                        <div className="font-medium text-sm">{entry.title}</div>
                      )}
                      {entry.content && (
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {entry.content}
                        </div>
                      )}
                      {entry.url && (
                        <a
                          href={entry.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline truncate block"
                        >
                          {entry.url}
                        </a>
                      )}
                      {(entry.project || entry.tags.length > 0 || entry.persons.length > 0) && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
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
                      <div className="text-xs text-muted-foreground pt-1">
                        {formatDistanceToNow(new Date(entry.createdAt), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}


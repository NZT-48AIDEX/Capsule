"use client"

import * as React from "react"
import { finalizeDraft, updateDraft } from "@/app/actions/daily-review"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import { Loader2, ExternalLink, Save, CheckSquare } from "lucide-react"
import Link from "next/link"

interface DailyReviewFormProps {
  yesterdayKey: string
  selectedEntryIds?: string[]
  initialDraft?: {
    id: string
    mattered: string
    unresolved: string
    next: string
    linkedEntryIds: string[]
    updatedAt: Date
    createdAt: Date
  } | null
  hasReflection?: boolean
  reflectionId?: string | null
}

/**
 * Parse unresolved text into task items
 * Splits on newlines, hyphens, and numbered lists
 */
function parseUnresolvedToTasks(unresolved: string): string[] {
  if (!unresolved.trim()) {
    return []
  }

  const tasks: string[] = []
  const lines = unresolved.split(/\n/)

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // Check for numbered list (1. 2. 3. etc or 1) 2) 3) etc)
    const numberedMatch = trimmed.match(/^\d+[.)]\s*(.+)$/)
    if (numberedMatch) {
      tasks.push(numberedMatch[1].trim())
      continue
    }

    // Check for bullet points (-, *, •)
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/)
    if (bulletMatch) {
      tasks.push(bulletMatch[1].trim())
      continue
    }

    // If line doesn't match patterns but has content, use it as-is
    if (trimmed.length > 0) {
      tasks.push(trimmed)
    }
  }

  return tasks.filter((task) => task.length > 0)
}

export function DailyReviewForm({ yesterdayKey, selectedEntryIds = [], initialDraft, hasReflection, reflectionId }: DailyReviewFormProps) {
  const [mattered, setMattered] = React.useState(initialDraft?.mattered || "")
  const [unresolved, setUnresolved] = React.useState(initialDraft?.unresolved || "")
  const [next, setNext] = React.useState(initialDraft?.next || "")
  const [convertToTasks, setConvertToTasks] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isAutosaving, setIsAutosaving] = React.useState(false)
  const [savedReflectionId, setSavedReflectionId] = React.useState<string | null>(null)
  const [hasDraft, setHasDraft] = React.useState(!!initialDraft)
  const autosaveTimeoutRef = React.useRef<NodeJS.Timeout | null>(null)

  const matteredRef = React.useRef<HTMLTextAreaElement>(null)

  // Update linked count from prop
  const linkedCount = selectedEntryIds.length

  // Parse unresolved to tasks for preview
  const previewTasks = React.useMemo(() => {
    if (!convertToTasks || !unresolved.trim()) {
      return []
    }
    return parseUnresolvedToTasks(unresolved)
  }, [convertToTasks, unresolved])

  // Use refs to store latest values for autosave to avoid dependency issues
  const matteredRefValue = React.useRef(mattered)
  const unresolvedRefValue = React.useRef(unresolved)
  const nextRefValue = React.useRef(next)
  const selectedEntryIdsRefValue = React.useRef(selectedEntryIds)

  React.useEffect(() => {
    matteredRefValue.current = mattered
    unresolvedRefValue.current = unresolved
    nextRefValue.current = next
    selectedEntryIdsRefValue.current = selectedEntryIds
  }, [mattered, unresolved, next, selectedEntryIds])

  // Autosave function
  const performAutosave = React.useCallback(async () => {
    const currentMattered = matteredRefValue.current
    const currentUnresolved = unresolvedRefValue.current
    const currentNext = nextRefValue.current
    const currentSelectedEntryIds = selectedEntryIdsRefValue.current

    // Don't save if all fields are empty
    if (!currentMattered.trim() && !currentUnresolved.trim() && !currentNext.trim() && currentSelectedEntryIds.length === 0) {
      return
    }

    setIsAutosaving(true)
    try {
      const result = await updateDraft({
        reviewedDayKey: yesterdayKey,
        mattered: currentMattered,
        unresolved: currentUnresolved,
        next: currentNext,
        linkedEntryIds: currentSelectedEntryIds,
      })

      if (result.success) {
        setHasDraft(true)
      }
    } catch (error) {
      console.error("Error autosaving draft:", error)
    } finally {
      setIsAutosaving(false)
    }
  }, [yesterdayKey])

  // Autosave debounce for text fields and selection changes
  React.useEffect(() => {
    // Don't autosave if reflection already exists
    if (hasReflection) {
      return
    }

    // Clear existing timeout
    if (autosaveTimeoutRef.current) {
      clearTimeout(autosaveTimeoutRef.current)
    }

    // Don't autosave if all fields are empty
    if (!mattered.trim() && !unresolved.trim() && !next.trim() && selectedEntryIds.length === 0) {
      return
    }

    // Set new timeout
    autosaveTimeoutRef.current = setTimeout(() => {
      performAutosave()
    }, 800)

    return () => {
      if (autosaveTimeoutRef.current) {
        clearTimeout(autosaveTimeoutRef.current)
      }
    }
  }, [mattered, unresolved, next, selectedEntryIds, performAutosave, hasReflection])

  // Keyboard shortcuts
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ⌘Enter or Ctrl+Enter to save
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        if (!isSaving && mattered && unresolved && next) {
          handleSave()
        }
      }

      // / to focus "What mattered?"
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement
        if (
          target.tagName !== "INPUT" &&
          target.tagName !== "TEXTAREA" &&
          !target.isContentEditable
        ) {
          e.preventDefault()
          matteredRef.current?.focus()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isSaving, mattered, unresolved, next])

  const handleSave = async () => {
    if (!mattered.trim() || !unresolved.trim() || !next.trim()) {
      toast.error("Please fill in all three sections")
      return
    }

    setIsSaving(true)

    try {
      const result = await finalizeDraft({
        dayKey: yesterdayKey,
        mattered: mattered.trim(),
        unresolved: unresolved.trim(),
        next: next.trim(),
        linkedEntryIds: selectedEntryIds,
        convertToTasks,
      })

      if (result.success && result.reflectionId) {
        setSavedReflectionId(result.reflectionId)
        setHasDraft(false)
        
        // Build toast message
        const tasksCreated = 'tasksCreated' in result ? result.tasksCreated : 0
        let description = result.updated 
          ? "Your reflection has been updated successfully."
          : "Your reflection has been saved successfully."
        
        if (tasksCreated > 0) {
          description = `Review saved + ${tasksCreated} ${tasksCreated === 1 ? 'task' : 'tasks'} created`
        }
        
        toast.success("Daily review saved!", {
          description,
        })
        
        // Reset form
        setMattered("")
        setUnresolved("")
        setNext("")
        setConvertToTasks(false)
      } else {
        const errorMessage =
          typeof result.error === "string"
            ? result.error
            : Array.isArray(result.error)
              ? result.error.map((e: any) => e.message || "Validation error").join(", ")
              : "Failed to save daily review"
        toast.error(errorMessage)
      }
    } catch (error) {
      console.error("Error saving daily review:", error)
      toast.error("An unexpected error occurred")
    } finally {
      setIsSaving(false)
    }
  }

  if (savedReflectionId) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4">
          <h3 className="mb-2 font-semibold text-green-700 dark:text-green-400">
            Review Saved!
          </h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Your daily review has been saved. You can view it in your timeline.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
              <Link href={`/timeline`}>
                View in Timeline
                <ExternalLink className="ml-2 size-4" />
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => {
                setSavedReflectionId(null)
                setMattered("")
                setUnresolved("")
                setNext("")
              }}
            >
              Write Another
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* View Saved Review Button */}
      {hasReflection && reflectionId && (
        <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-green-700 dark:text-green-400">
                Review already saved
              </p>
              <p className="text-xs text-muted-foreground">
                You've already completed your review for yesterday
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href={`/timeline?entry=${reflectionId}`}>
                View Saved Review
                <ExternalLink className="ml-2 size-4" />
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Draft Indicator */}
      {hasDraft && !hasReflection && (
        <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 flex items-center gap-2">
          <Save className="size-4 text-blue-700 dark:text-blue-400" />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-700 dark:text-blue-400">
              {initialDraft ? "Continue Review" : "Draft saved"}
            </p>
            <p className="text-xs text-muted-foreground">
              {isAutosaving ? "Autosaving..." : "Your progress is being saved automatically"}
            </p>
          </div>
        </div>
      )}

      {/* Linked Entries Counter */}
      <div className="flex items-center justify-between rounded-lg border border-border bg-accent/50 px-3 py-2">
        <span className="text-sm text-muted-foreground">Linked entries</span>
        <span className="text-sm font-semibold">{linkedCount}</span>
      </div>

      {/* What Mattered */}
      <div className="space-y-2">
        <Label htmlFor="mattered">What mattered?</Label>
        <Textarea
          id="mattered"
          ref={matteredRef}
          placeholder="What were the most important things from yesterday?"
          value={mattered}
          onChange={(e) => setMattered(e.target.value)}
          rows={4}
          className="resize-none"
        />
      </div>

      {/* What's Unresolved */}
      <div className="space-y-2">
        <Label htmlFor="unresolved">What's unresolved?</Label>
        <Textarea
          id="unresolved"
          placeholder="What's still hanging or needs attention?"
          value={unresolved}
          onChange={(e) => setUnresolved(e.target.value)}
          rows={4}
          className="resize-none"
        />
        
        {/* Convert to Tasks Toggle */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-accent/30 p-3">
          <div className="flex items-center gap-2">
            <CheckSquare className="size-4 text-muted-foreground" />
            <Label htmlFor="convertToTasks" className="text-sm font-normal cursor-pointer">
              Convert unresolved into tasks for today
            </Label>
          </div>
          <Switch
            id="convertToTasks"
            checked={convertToTasks}
            onCheckedChange={setConvertToTasks}
          />
        </div>

        {/* Task Preview */}
        {convertToTasks && previewTasks.length > 0 && (
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/10 p-3 space-y-2">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Tasks that will be created:
            </p>
            <ul className="space-y-1.5">
              {previewTasks.map((task, index) => {
                const title = task.length > 80 ? task.substring(0, 80) + "..." : task
                return (
                  <li key={index} className="text-xs text-muted-foreground flex items-start gap-2">
                    <span className="text-blue-600 dark:text-blue-400 mt-0.5">•</span>
                    <span>{title}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        {convertToTasks && previewTasks.length === 0 && unresolved.trim() && (
          <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-3">
            <p className="text-xs text-amber-700 dark:text-amber-400">
              No tasks found. Use bullet points (-, *, •) or numbered lists (1., 2., etc) to create tasks.
            </p>
          </div>
        )}
      </div>

      {/* What's Next */}
      <div className="space-y-2">
        <Label htmlFor="next">What's next?</Label>
        <Textarea
          id="next"
          placeholder="What are you focusing on today?"
          value={next}
          onChange={(e) => setNext(e.target.value)}
          rows={4}
          className="resize-none"
        />
      </div>

      {/* Save Button */}
      <Button
        onClick={handleSave}
        disabled={isSaving || !mattered.trim() || !unresolved.trim() || !next.trim() || hasReflection}
        className="w-full"
        size="lg"
      >
        {hasReflection ? (
          "Already saved"
        ) : isSaving ? (
          <>
            <Loader2 className="mr-2 size-4 animate-spin" />
            Saving...
          </>
        ) : (
          "Save Daily Review"
        )}
      </Button>

      {/* Keyboard Shortcuts Hint */}
      <div className="text-xs text-muted-foreground space-y-1">
        <p>Keyboard shortcuts:</p>
        <ul className="list-disc list-inside space-y-0.5 ml-2">
          <li>
            <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-xs">
              ⌘
            </kbd>{" "}
            <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-xs">
              Enter
            </kbd>{" "}
            to save
          </li>
          <li>
            <kbd className="px-1.5 py-0.5 rounded bg-muted border border-border text-xs">
              /
            </kbd>{" "}
            to focus "What mattered?"
          </li>
        </ul>
      </div>
    </div>
  )
}


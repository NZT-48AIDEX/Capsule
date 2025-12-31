"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { EntryType } from "@prisma/client"
import { format } from "date-fns"
import {
  FileText,
  Link as LinkIcon,
  Camera,
  Mic,
  CheckSquare,
  X,
  Edit,
  Save,
  Trash2,
  BookOpen,
  Calendar,
} from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { TagPicker } from "./tag-picker"
import { PeoplePicker } from "./people-picker"
import { ProjectPicker } from "./project-picker"
import { updateEntry, deleteEntry } from "@/app/actions/entries"
import { setEntryProject } from "@/app/actions/projects"
import { toggleTaskCompletion } from "@/app/actions/tasks"
import { getLinkedEntries, getReflectionsMentioningEntry } from "@/app/actions/daily-review"
import { getLinkedDailyReflections } from "@/app/actions/weekly-review"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Loader2 } from "lucide-react"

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

interface EntryDetailDrawerProps {
  entry: Entry | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onEntryUpdated?: (entry: Entry) => void
  onEntryDeleted?: (entryId: string) => void
  onEntryClick?: (entry: Entry) => void
}

const entrySchema = z.object({
  type: z.nativeEnum(EntryType),
  title: z.string().optional(),
  content: z.string().optional(),
  url: z.string().url().optional().or(z.literal("")),
  mood: z.string().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  tagIds: z.array(z.string()),
  personIds: z.array(z.string()),
})

type EntryFormData = z.infer<typeof entrySchema>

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

export function EntryDetailDrawer({
  entry,
  open,
  onOpenChange,
  onEntryUpdated,
  onEntryDeleted,
  onEntryClick,
}: EntryDetailDrawerProps) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [isSaving, setIsSaving] = React.useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>([])
  const [selectedPersonIds, setSelectedPersonIds] = React.useState<string[]>([])
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null)
  const [isUpdatingProject, setIsUpdatingProject] = React.useState(false)
  const [linkedEntries, setLinkedEntries] = React.useState<Entry[]>([])
  const [mentionedReflections, setMentionedReflections] = React.useState<Entry[]>([])
  const [isLoadingLinks, setIsLoadingLinks] = React.useState(false)

  const form = useForm<EntryFormData>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      type: EntryType.NOTE,
      title: "",
      content: "",
      url: "",
      mood: "",
      energy: undefined,
      tagIds: [],
      personIds: [],
    },
  })

  // Reset form when entry changes
  React.useEffect(() => {
    if (entry) {
      form.reset({
        type: entry.type,
        title: entry.title || "",
        content: entry.content || "",
        url: entry.url || "",
        mood: entry.mood || "",
        energy: entry.energy || undefined,
        tagIds: [],
        personIds: [],
      })
      setSelectedTagIds(entry.tags.map((t) => t.tag.id))
      setSelectedPersonIds(entry.persons.map((p) => p.person.id))
      setSelectedProjectId(entry.projectId || entry.project?.id || null)
      setIsEditing(false)
      
      // Load linked entries or mentioned reflections
      loadReflectionLinks()
    }
  }, [entry, form])

  const loadReflectionLinks = async () => {
    if (!entry) return

    setIsLoadingLinks(true)
    try {
      if (entry.type === EntryType.REFLECTION) {
        // Load linked entries
        const result = await getLinkedEntries(entry.id)
        if (result.success) {
          setLinkedEntries(result.entries as Entry[])
        }
        setMentionedReflections([])
      } else if (entry.type === EntryType.WEEKLY_REFLECTION) {
        // Load linked daily reflections
        const result = await getLinkedDailyReflections(entry.id)
        if (result.success) {
          setLinkedEntries(result.reflections as Entry[])
        }
        setMentionedReflections([])
      } else {
        // Load reflections that mention this entry
        const result = await getReflectionsMentioningEntry(entry.id)
        if (result.success) {
          setMentionedReflections(result.reflections as Entry[])
        }
        setLinkedEntries([])
      }
    } catch (error) {
      console.error("Error loading reflection links:", error)
    } finally {
      setIsLoadingLinks(false)
    }
  }

  // Keyboard shortcuts
  React.useEffect(() => {
    if (!open || !entry) return

    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input/textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        // Allow ⌘Enter to save when in edit mode
        if (isEditing && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
          e.preventDefault()
          handleSave()
        }
        // Allow Delete key when focused
        if (isEditing && e.key === "Delete" && e.target.value === "") {
          // Only trigger if input is empty
          return
        }
        return
      }

      // e to edit
      if (e.key === "e" && !isEditing) {
        e.preventDefault()
        setIsEditing(true)
      }

      // ⌘Enter to save
      if (isEditing && (e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault()
        handleSave()
      }

      // Delete to delete (when not editing)
      if (!isEditing && e.key === "Delete") {
        e.preventDefault()
        setShowDeleteDialog(true)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, entry, isEditing])

  const handleSave = async () => {
    if (!entry) return

    setIsSaving(true)
    const formData = form.getValues()

    const result = await updateEntry({
      id: entry.id,
      ...formData,
      tagIds: selectedTagIds,
      personIds: selectedPersonIds,
    })

    if (result.success && result.entry) {
      toast.success("Entry updated successfully!")
      setIsEditing(false)
      onEntryUpdated?.(result.entry as Entry)
    } else {
      const errorMessage =
        typeof result.error === "string"
          ? result.error
          : Array.isArray(result.error)
            ? result.error.map((e: any) => e.message || "Validation error").join(", ")
            : "Failed to update entry"
      toast.error(errorMessage)
    }
    setIsSaving(false)
  }

  const handleDelete = async () => {
    if (!entry) return

    setIsDeleting(true)
    const result = await deleteEntry(entry.id)

    if (result.success) {
      toast.success("Entry deleted successfully!")
      onEntryDeleted?.(entry.id)
      onOpenChange(false)
    } else {
      toast.error("Failed to delete entry")
    }
    setIsDeleting(false)
    setShowDeleteDialog(false)
  }

  if (!entry) return null

  const Icon = typeIcons[entry.type] || FileText
  const typeLabel = typeLabels[entry.type] || "Entry"
  const typeColor = typeColors[entry.type] || typeColors.NOTE

  const displayTitle = entry.title || `Untitled ${typeLabel}`
  const date = new Date(entry.createdAt)
  const entryType = form.watch("type")
  const energy = form.watch("energy")
  const isTask = entry.type === EntryType.TASK
  const isDone = entry.isDone || false

  const handleTaskCompletionToggle = async (checked: boolean) => {
    const result = await toggleTaskCompletion(entry.id, checked)
    if (result.success && result.entry) {
      onEntryUpdated?.(result.entry as Entry)
      toast.success(checked ? "Task marked as complete" : "Task marked as incomplete")
    } else {
      toast.error("Failed to update task")
    }
  }

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
          <SheetHeader>
            <div className="flex items-start justify-between gap-4">
              <SheetTitle className="text-2xl font-semibold pr-8">
                {isEditing ? "Edit Entry" : displayTitle}
              </SheetTitle>
              <div className="flex items-center gap-2">
                {!isEditing && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setIsEditing(true)}
                      title="Edit (e)"
                    >
                      <Edit className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setShowDeleteDialog(true)}
                      title="Delete (Delete)"
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                >
                  <X className="size-4" />
                </Button>
              </div>
            </div>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {isEditing ? (
              <form onSubmit={form.handleSubmit(handleSave)} className="space-y-6">
                {/* Type */}
                <div className="space-y-2">
                  <Label htmlFor="edit-type">Type</Label>
                  <Select
                    value={form.watch("type")}
                    onValueChange={(value) => form.setValue("type", value as EntryType)}
                  >
                    <SelectTrigger id="edit-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={EntryType.NOTE}>Note</SelectItem>
                      <SelectItem value={EntryType.LINK}>Link</SelectItem>
                      <SelectItem value={EntryType.TASK}>Task</SelectItem>
                      <SelectItem value={EntryType.SCREENSHOT}>Screenshot</SelectItem>
                      <SelectItem value={EntryType.VOICE}>Voice</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="edit-title">Title</Label>
                  <Input
                    id="edit-title"
                    {...form.register("title")}
                    placeholder="Enter a title..."
                  />
                </div>

                {/* URL (for LINK type) */}
                {entryType === EntryType.LINK && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-url">URL</Label>
                    <Input
                      id="edit-url"
                      type="url"
                      {...form.register("url")}
                      placeholder="https://example.com"
                    />
                  </div>
                )}

                {/* Content */}
                <div className="space-y-2">
                  <Label htmlFor="edit-content">Content</Label>
                  <Textarea
                    id="edit-content"
                    {...form.register("content")}
                    placeholder="Enter content..."
                    rows={10}
                    className="resize-none"
                  />
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <Label>Tags</Label>
                  <TagPicker
                    selectedTagIds={selectedTagIds}
                    onSelectionChange={setSelectedTagIds}
                  />
                </div>

                {/* People */}
                <div className="space-y-2">
                  <Label>People</Label>
                  <PeoplePicker
                    selectedPersonIds={selectedPersonIds}
                    onSelectionChange={setSelectedPersonIds}
                  />
                </div>

                {/* Project */}
                <div className="space-y-2">
                  <Label>Project</Label>
                  <ProjectPicker
                    selectedProjectId={selectedProjectId}
                    onSelectionChange={async (projectId) => {
                      if (!entry) return
                      
                      // Optimistic update
                      const previousProjectId = selectedProjectId
                      setSelectedProjectId(projectId)
                      setIsUpdatingProject(true)

                      try {
                        const result = await setEntryProject({
                          entryId: entry.id,
                          projectId,
                        })

                        if (result.success) {
                          toast.success(
                            projectId
                              ? "Entry assigned to project"
                              : "Entry removed from project"
                          )
                          // Update entry with new project data
                          if (onEntryUpdated && result.entry) {
                            onEntryUpdated(result.entry as Entry)
                          }
                        } else {
                          // Revert on error
                          setSelectedProjectId(previousProjectId)
                          toast.error("Failed to update project", {
                            description: typeof result.error === "string" ? result.error : "Please try again.",
                          })
                        }
                      } catch (error) {
                        // Revert on error
                        setSelectedProjectId(previousProjectId)
                        console.error("Error updating project:", error)
                        toast.error("Failed to update project", {
                          description: "An unexpected error occurred.",
                        })
                      } finally {
                        setIsUpdatingProject(false)
                      }
                    }}
                    disabled={isUpdatingProject}
                  />
                </div>

                {/* Energy & Mood */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Energy Level (1-10)</Label>
                    <div className="space-y-2">
                      <Slider
                        min={1}
                        max={10}
                        step={1}
                        value={energy ? [energy] : [5]}
                        onValueChange={([value]) => form.setValue("energy", value)}
                      />
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>1</span>
                        <span className="font-medium">{energy || 5}</span>
                        <span>10</span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-mood">Mood</Label>
                    <Input
                      id="edit-mood"
                      {...form.register("mood")}
                      placeholder="How are you feeling?"
                    />
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3 pt-4">
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="gap-2"
                  >
                    <Save className="size-4" />
                    {isSaving ? "Saving..." : "Save (⌘Enter)"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false)
                      form.reset()
                      setSelectedTagIds(entry.tags.map((t) => t.tag.id))
                      setSelectedPersonIds(entry.persons.map((p) => p.person.id))
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <>
                {/* Type Badge and Task Completion */}
                <div className="flex items-center gap-3">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-medium",
                      typeColor
                    )}
                  >
                    <Icon className="size-4" />
                    {typeLabel}
                  </span>
                  {isTask && (
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={isDone}
                        onCheckedChange={handleTaskCompletionToggle}
                      />
                      <span className="text-sm text-muted-foreground">
                        {isDone ? "Completed" : "Incomplete"}
                      </span>
                      {isDone && entry.doneAt && (
                        <span className="text-xs text-muted-foreground">
                          ({format(new Date(entry.doneAt), "MMM d, yyyy 'at' p")})
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Metadata */}
                <div className="space-y-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">Created:</span>
                    <span>{format(date, "PPP 'at' p")}</span>
                  </div>
            {entry.updatedAt &&
              entry.updatedAt.getTime() !== entry.createdAt.getTime() && (
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Updated:</span>
                  <span>{format(new Date(entry.updatedAt), "PPP 'at' p")}</span>
                </div>
              )}
                  {entry.sourceApp && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">Source:</span>
                      <span>{entry.sourceApp}</span>
                    </div>
                  )}
                  {(entry.mood || entry.energy !== null) && (
                    <div className="flex items-center gap-4">
                      {entry.mood && (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Mood:</span>
                          <span>{entry.mood}</span>
                        </div>
                      )}
                      {entry.energy !== null && (
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Energy:</span>
                          <span>{entry.energy}/10</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* URL */}
                {entry.url && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">URL</h3>
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline break-all"
                    >
                      {entry.url}
                    </a>
                  </div>
                )}

                {/* Content */}
                {entry.content && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Content</h3>
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {entry.content}
                      </p>
                    </div>
                  </div>
                )}

                {/* Tags */}
                {entry.tags.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Tags</h3>
                    <div className="flex flex-wrap gap-2">
                      {entry.tags.map(({ tag }) => (
                        <span
                          key={tag.id}
                          className="inline-flex items-center rounded-full border border-border bg-accent px-3 py-1 text-sm"
                        >
                          {tag.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* People */}
                {entry.persons.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">People</h3>
                    <div className="flex flex-wrap gap-2">
                      {entry.persons.map(({ person }) => (
                        <span
                          key={person.id}
                          className="inline-flex items-center rounded-full border border-border bg-accent px-3 py-1 text-sm"
                        >
                          @{person.name}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Entries (for REFLECTION entries) */}
                {entry.type === EntryType.REFLECTION && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Linked Entries
                    </h3>
                    {isLoadingLinks ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading...
                      </div>
                    ) : linkedEntries.length > 0 ? (
                      <div className="space-y-2">
                        {linkedEntries.map((linkedEntry) => {
                          const LinkedIcon = typeIcons[linkedEntry.type] || FileText
                          const linkedTypeLabel = typeLabels[linkedEntry.type] || "Entry"
                          return (
                            <button
                              key={linkedEntry.id}
                              onClick={() => {
                                onOpenChange(false)
                                // Trigger entry click after a brief delay to allow drawer to close
                                setTimeout(() => {
                                  onEntryClick?.(linkedEntry)
                                }, 100)
                              }}
                              className="w-full text-left rounded-lg border border-border bg-card p-3 hover:bg-accent/50 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <LinkedIcon className="size-4 text-muted-foreground" />
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm truncate">
                                    {linkedEntry.title || `Untitled ${linkedTypeLabel}`}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {linkedTypeLabel}
                                  </div>
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No linked entries</p>
                    )}
                  </div>
                )}

                {/* Linked Daily Reflections (for WEEKLY_REFLECTION entries) */}
                {entry.type === EntryType.WEEKLY_REFLECTION && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Linked Daily Reflections
                    </h3>
                    {isLoadingLinks ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading...
                      </div>
                    ) : linkedEntries.length > 0 ? (
                      <div className="space-y-2">
                        {linkedEntries.map((linkedReflection) => {
                          // Parse reviewedDayKey
                          let reviewedDayKey: string | null = null
                          if (linkedReflection.rawMeta) {
                            try {
                              const meta = JSON.parse(linkedReflection.rawMeta)
                              reviewedDayKey = meta.reviewedDayKey || null
                            } catch {
                              // Invalid JSON, ignore
                            }
                          }
                          return (
                            <button
                              key={linkedReflection.id}
                              onClick={() => {
                                onOpenChange(false)
                                // Trigger entry click after a brief delay to allow drawer to close
                                setTimeout(() => {
                                  onEntryClick?.(linkedReflection)
                                }, 100)
                              }}
                              className="w-full text-left rounded-lg border border-border bg-card p-3 hover:bg-accent/50 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <BookOpen className="size-4 text-muted-foreground" />
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm truncate">
                                    {linkedReflection.title || "Daily Review"}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {reviewedDayKey ? `Reviewed: ${reviewedDayKey}` : linkedReflection.dayKey || "Reflection"}
                                  </div>
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No linked daily reflections</p>
                    )}
                  </div>
                )}

                {/* Mentioned in Reflections (for normal entries) */}
                {entry.type !== EntryType.REFLECTION && entry.type !== EntryType.WEEKLY_REFLECTION && (
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">
                      Mentioned in Reflections
                    </h3>
                    {isLoadingLinks ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="size-4 animate-spin" />
                        Loading...
                      </div>
                    ) : mentionedReflections.length > 0 ? (
                      <div className="space-y-2">
                        {mentionedReflections.map((reflection) => {
                          // Parse reviewedDayKey
                          let reviewedDayKey: string | null = null
                          if (reflection.rawMeta) {
                            try {
                              const meta = JSON.parse(reflection.rawMeta)
                              reviewedDayKey = meta.reviewedDayKey || null
                            } catch {
                              // Invalid JSON, ignore
                            }
                          }
                          return (
                            <button
                              key={reflection.id}
                              onClick={() => {
                                onOpenChange(false)
                                setTimeout(() => {
                                  onEntryClick?.(reflection)
                                }, 100)
                              }}
                              className="w-full text-left rounded-lg border border-border bg-card p-3 hover:bg-accent/50 transition-colors"
                            >
                              <div className="flex items-center gap-2">
                                <BookOpen className="size-4 text-indigo-600 dark:text-indigo-400" />
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-sm truncate">
                                    {reflection.title || "Untitled Reflection"}
                                  </div>
                                  {reviewedDayKey && (
                                    <div className="text-xs text-muted-foreground">
                                      Reviewed: {reviewedDayKey}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Not mentioned in any reflections
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Entry</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this entry? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

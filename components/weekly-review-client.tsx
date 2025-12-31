"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { finalizeWeeklyReview, createWeeklyClosureTasks } from "@/app/actions/weekly-review"
import { EntryDetailDrawer } from "@/components/entry-detail-drawer"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { format, formatDistanceToNow } from "date-fns"
import { Calendar, CheckCircle2, Loader2, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

interface Reflection {
  id: string
  createdAt: Date
  content: string | null
  dayKey: string
  reviewedDayKey: string | null
}

interface WeeklyReflection {
  id: string
  createdAt: Date
  updatedAt: Date
  content: string | null
  rawMeta: string | null
}

interface WeekStats {
  totalEntries: number
  totalTasks: number
  completedTasks: number
  topTags: Array<{ id: string; name: string; color: string | null; count: number }>
  topPeople: Array<{ id: string; name: string; count: number }>
  topProjects?: Array<{ id: string; name: string; color: string | null; entryCount: number; openTasksCount: number }>
}

interface UnresolvedItem {
  text: string
  count: number
}

interface WeeklyReviewClientProps {
  thisWeekKey: string
  thisWeekRange: string
  thisWeekReflections: Reflection[]
  thisWeekExisting: WeeklyReflection | null
  thisWeekStats: WeekStats | null
  thisWeekDayKeys: string[]
  lastWeekKey: string
  lastWeekRange: string
  lastWeekReflections: Reflection[]
  lastWeekExisting: WeeklyReflection | null
  lastWeekStats: WeekStats | null
  lastWeekDayKeys: string[]
  selectedWeek: "THIS" | "LAST"
  selectedWeekKey: string
  selectedWeekRange: string
  selectedReflections: Reflection[]
  selectedExisting: WeeklyReflection | null
  selectedStats: WeekStats | null
  selectedWeekDayKeys: string[]
  selectedUnresolved: UnresolvedItem[]
  isWeekInProgress: boolean
  daysElapsedInWeek: number
}

export function WeeklyReviewClient({
  thisWeekKey,
  thisWeekRange,
  thisWeekReflections,
  thisWeekExisting,
  thisWeekStats,
  thisWeekDayKeys,
  lastWeekKey,
  lastWeekRange,
  lastWeekReflections,
  lastWeekExisting,
  lastWeekStats,
  lastWeekDayKeys,
  selectedWeek,
  selectedWeekKey,
  selectedWeekRange,
  selectedReflections,
  selectedExisting,
  selectedStats,
  selectedWeekDayKeys,
  selectedUnresolved,
  isWeekInProgress,
  daysElapsedInWeek,
}: WeeklyReviewClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [selectedReflectionIds, setSelectedReflectionIds] = React.useState<string[]>(
    selectedReflections.map((r) => r.id)
  )
  const [isGenerating, setIsGenerating] = React.useState(false)
  const [showRegenerateDialog, setShowRegenerateDialog] = React.useState(false)
  const [selectedEntry, setSelectedEntry] = React.useState<any>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [selectedUnresolvedItems, setSelectedUnresolvedItems] = React.useState<Set<string>>(
    new Set(selectedUnresolved.slice(0, 3).map((item) => item.text))
  )
  const [isCreatingTasks, setIsCreatingTasks] = React.useState(false)
  const [tasksCreated, setTasksCreated] = React.useState<number | null>(null)

  // Update selected reflection IDs when week changes
  React.useEffect(() => {
    setSelectedReflectionIds(selectedReflections.map((r) => r.id))
  }, [selectedReflections])

  // Update selected unresolved items when week changes
  React.useEffect(() => {
    setSelectedUnresolvedItems(new Set(selectedUnresolved.slice(0, 3).map((item) => item.text)))
    setTasksCreated(null)
  }, [selectedUnresolved])

  // Parse weekly summary from existing weekly reflection
  const weeklySummary = React.useMemo(() => {
    if (!selectedExisting?.rawMeta) return null
    try {
      const meta = JSON.parse(selectedExisting.rawMeta)
      return meta.weeklySummary || null
    } catch {
      return null
    }
  }, [selectedExisting])

  // Check if existing review is a preview
  const isPreview = React.useMemo(() => {
    if (!selectedExisting?.rawMeta) return false
    try {
      const meta = JSON.parse(selectedExisting.rawMeta)
      return meta.isPreview === true
    } catch {
      return false
    }
  }, [selectedExisting])

  // Determine button text
  const buttonText = React.useMemo(() => {
    if (isGenerating) return "Generating..."
    if (isWeekInProgress && !selectedExisting) {
      return "Preview Week"
    }
    if (isWeekInProgress && selectedExisting) {
      return "Regenerate Preview"
    }
    if (selectedExisting) {
      return "Regenerate"
    }
    return "Generate Weekly Review"
  }, [isGenerating, isWeekInProgress, selectedExisting])

  // Check if we should show suggestion message
  const shouldShowSuggestion = selectedWeek === "THIS" && 
    thisWeekReflections.length === 0 && 
    lastWeekReflections.length >= 1

  const handleWeekToggle = (week: "THIS" | "LAST") => {
    const params = new URLSearchParams(searchParams.toString())
    if (week === "LAST") {
      params.set("week", "LAST")
    } else {
      params.delete("week")
    }
    const newUrl = params.toString() ? `/weekly?${params.toString()}` : "/weekly"
    router.push(newUrl)
  }

  const handleToggleUnresolvedItem = (text: string) => {
    setSelectedUnresolvedItems((prev) => {
      const next = new Set(prev)
      if (next.has(text)) {
        next.delete(text)
      } else {
        next.add(text)
      }
      return next
    })
  }

  const handleCreateTasks = async () => {
    const itemsToCreate = selectedUnresolved.filter((item) =>
      selectedUnresolvedItems.has(item.text)
    )

    if (itemsToCreate.length === 0) {
      toast.error("Please select at least one item to convert")
      return
    }

    setIsCreatingTasks(true)
    try {
      const result = await createWeeklyClosureTasks({
        weekKey: selectedWeekKey,
        items: itemsToCreate,
      })

      if (result.success) {
        setTasksCreated(result.createdCount)
        toast.success(`Created ${result.createdCount} task${result.createdCount !== 1 ? "s" : ""}`)
        router.refresh()
      } else {
        toast.error("Failed to create tasks", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
      }
    } catch (error) {
      console.error("Error creating tasks:", error)
      toast.error("Failed to create tasks", {
        description: "An unexpected error occurred.",
      })
    } finally {
      setIsCreatingTasks(false)
    }
  }

  const handleToggleReflection = (reflectionId: string) => {
    setSelectedReflectionIds((prev) =>
      prev.includes(reflectionId)
        ? prev.filter((id) => id !== reflectionId)
        : [...prev, reflectionId]
    )
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const result = await finalizeWeeklyReview({
        weekKey: selectedWeekKey,
        linkedDailyReflectionIds: selectedReflectionIds,
        isPreview: isWeekInProgress,
        daysIncluded: isWeekInProgress ? daysElapsedInWeek : undefined,
      })

      if (result.success) {
        toast.success("Weekly review generated successfully!", {
          description: "Your review has been saved and is ready to view.",
        })
        // Refresh the page to show updated data
        router.refresh()
      } else {
        toast.error("Failed to generate weekly review", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
      }
    } catch (error) {
      console.error("Error generating weekly review:", error)
      toast.error("Failed to generate weekly review", {
        description: "An unexpected error occurred.",
      })
    } finally {
      setIsGenerating(false)
      setShowRegenerateDialog(false)
    }
  }

  const handleReflectionClick = async (reflection: Reflection) => {
    // Fetch full entry data for drawer
    try {
      const response = await fetch(`/api/entries/${reflection.id}`)
      if (response.ok) {
        const entry = await response.json()
        // Convert dates from strings to Date objects
        const entryWithDates = {
          ...entry,
          createdAt: new Date(entry.createdAt),
          updatedAt: entry.updatedAt ? new Date(entry.updatedAt) : undefined,
          doneAt: entry.doneAt ? new Date(entry.doneAt) : null,
        }
        setSelectedEntry(entryWithDates)
        setIsDrawerOpen(true)
      } else {
        toast.error("Failed to load entry details")
      }
    } catch (error) {
      console.error("Error fetching entry:", error)
      toast.error("Failed to load entry details")
    }
  }

  const getContentPreview = (content: string | null): string => {
    if (!content) return "No content"
    // Extract first meaningful line
    const lines = content.split("\n").filter((line) => line.trim().length > 0)
    const firstLine = lines[0] || ""
    return firstLine.length > 100 ? firstLine.substring(0, 100) + "..." : firstLine
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Weekly Review</h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-muted-foreground">{selectedWeekRange}</p>
            {isWeekInProgress && (
              <Badge variant="secondary" className="text-xs">
                Week in progress • Day {daysElapsedInWeek} of 7
              </Badge>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {weeklySummary ? (
            <Badge variant="secondary" className="gap-2">
              <CheckCircle2 className="size-3" />
              Generated {formatDistanceToNow(new Date(selectedExisting!.updatedAt), { addSuffix: true })}
              {isPreview && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded bg-primary/10 text-primary text-xs font-medium">
                  Preview
                </span>
              )}
            </Badge>
          ) : isWeekInProgress ? (
            <Badge variant="outline" className="gap-2">
              Preview available
            </Badge>
          ) : null}
          <Button
            onClick={() => {
              if (weeklySummary) {
                setShowRegenerateDialog(true)
              } else {
                handleGenerate()
              }
            }}
            disabled={isGenerating || selectedReflectionIds.length === 0}
            className="gap-2"
          >
            {isGenerating ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Calendar className="size-4" />
                {buttonText}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Week Toggle */}
      <div className="flex items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-card p-1">
          <button
            onClick={() => handleWeekToggle("THIS")}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-md transition-colors",
              selectedWeek === "THIS"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            This Week
          </button>
          <button
            onClick={() => handleWeekToggle("LAST")}
            className={cn(
              "px-4 py-2 text-sm font-medium rounded-md transition-colors",
              selectedWeek === "LAST"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Last Week
          </button>
        </div>
      </div>

      {/* Suggestion Message */}
      {shouldShowSuggestion && (
        <div className="rounded-lg border border-border bg-card p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Calendar className="size-5 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Want to view last week's review?</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                You have {lastWeekReflections.length} daily review{lastWeekReflections.length !== 1 ? "s" : ""} from last week.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleWeekToggle("LAST")}
          >
            Switch to Last Week
          </Button>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Panel: Daily Reviews */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>
                Daily Reviews {selectedWeek === "THIS" ? "This Week" : "Last Week"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedReflections.length === 0 ? (
                <div className="py-12 text-center">
                  <Calendar className="size-12 mx-auto text-muted-foreground mb-4" />
                  {selectedWeek === "THIS" ? (
                    <>
                      <h3 className="text-lg font-semibold mb-2">Nothing yet this week</h3>
                      <p className="text-sm text-muted-foreground mb-6">
                        Do 1 daily review to unlock a meaningful weekly summary.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3 justify-center">
                        <Button
                          onClick={() => router.push("/review")}
                          className="gap-2"
                        >
                          <Calendar className="size-4" />
                          Start Daily Review
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => handleWeekToggle("LAST")}
                        >
                          Switch to Last Week
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-muted-foreground mb-2">
                        No daily reviews for that week
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Complete your daily reviews to generate a weekly summary.
                      </p>
                    </>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedReflections.map((reflection) => (
                    <div
                      key={reflection.id}
                      className={cn(
                        "rounded-xl border border-border bg-card p-4 transition-colors",
                        "hover:bg-accent/50 cursor-pointer"
                      )}
                      onClick={() => handleReflectionClick(reflection)}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          checked={selectedReflectionIds.includes(reflection.id)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              handleToggleReflection(reflection.id)
                            } else {
                              handleToggleReflection(reflection.id)
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-1"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-medium">
                              {reflection.reviewedDayKey || reflection.dayKey}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(reflection.createdAt), "MMM d")}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {getContentPreview(reflection.content)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Panel: Summary and Stats */}
        <div className="lg:col-span-1 space-y-6">
          {/* Weekly Summary Card */}
          {weeklySummary ? (
            <Card>
              <CardHeader>
                <CardTitle>Weekly Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Themes */}
                {weeklySummary.themes && weeklySummary.themes.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-2">Themes</h3>
                    <div className="flex flex-wrap gap-2">
                      {weeklySummary.themes.map((theme: string, idx: number) => (
                        <Badge key={idx} variant="secondary">
                          {theme}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Summary */}
                {weeklySummary.summary && weeklySummary.summary.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-2">What Stood Out</h3>
                    <ul className="space-y-1 text-sm">
                      {weeklySummary.summary.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-muted-foreground mt-1">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Wins */}
                {weeklySummary.wins && weeklySummary.wins.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-2">Wins</h3>
                    <ul className="space-y-1 text-sm">
                      {weeklySummary.wins.map((win: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-muted-foreground mt-1">•</span>
                          <span>{win}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Recurring Unresolved */}
                {weeklySummary.recurringUnresolved && weeklySummary.recurringUnresolved.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-2">Recurring Unresolved</h3>
                    <ul className="space-y-1 text-sm">
                      {weeklySummary.recurringUnresolved.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-muted-foreground mt-1">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : null}

          {/* Weekly Closure Card */}
          {selectedUnresolved.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Weekly Closure</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Top unresolved items from this week's daily reflections
                </p>

                {/* Top 3 items preview */}
                {selectedUnresolved.slice(0, 3).length > 0 && (
                  <div className="space-y-2">
                    {selectedUnresolved.slice(0, 3).map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-sm">
                        <span className="text-muted-foreground">{item.count}x</span>
                        <span className="flex-1">{item.text}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Checkbox list for all items */}
                {selectedUnresolved.length > 0 && (
                  <div className="space-y-2 border-t pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Select items to convert:</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          if (selectedUnresolvedItems.size === selectedUnresolved.length) {
                            setSelectedUnresolvedItems(new Set())
                          } else {
                            setSelectedUnresolvedItems(new Set(selectedUnresolved.map((item) => item.text)))
                          }
                        }}
                        className="h-6 text-xs"
                      >
                        {selectedUnresolvedItems.size === selectedUnresolved.length ? "Deselect All" : "Select All"}
                      </Button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedUnresolved.map((item, idx) => (
                        <div key={idx} className="flex items-start gap-2">
                          <Checkbox
                            checked={selectedUnresolvedItems.has(item.text)}
                            onCheckedChange={() => handleToggleUnresolvedItem(item.text)}
                            className="mt-1"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground">{item.count}x</span>
                              <span className="text-sm">{item.text}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Action buttons */}
                <div className="space-y-2 pt-2">
                  {tasksCreated === null ? (
                    <>
                      <Button
                        onClick={handleCreateTasks}
                        disabled={isCreatingTasks || selectedUnresolvedItems.size === 0}
                        className="w-full gap-2"
                      >
                        {isCreatingTasks ? (
                          <>
                            <Loader2 className="size-4 animate-spin" />
                            Creating tasks...
                          </>
                        ) : (
                          <>
                            <Calendar className="size-4" />
                            Convert to tasks
                          </>
                        )}
                      </Button>
                      <p className="text-xs text-muted-foreground text-center">
                        Tasks will be created for today and tagged as weekly_review.
                      </p>
                    </>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        className="w-full gap-2"
                        onClick={() => router.push("/")}
                      >
                        <ExternalLink className="size-4" />
                        View Open Loops
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full"
                        onClick={() => setTasksCreated(null)}
                      >
                        Convert more items
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Weekly Summary Card (if no summary yet) */}
          {!weeklySummary && (
            <Card>
              <CardHeader>
                <CardTitle>Weekly Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="py-8 text-center text-muted-foreground">
                  <p>Generate a weekly review to see your summary</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats Cards */}
          {selectedStats && (
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Entries</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{selectedStats.totalEntries}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedWeek === "THIS" ? "This week" : "That week"}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium">Tasks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{selectedStats.totalTasks}</div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedStats.completedTasks} completed
                  </p>
                </CardContent>
              </Card>

              {selectedStats.topTags && selectedStats.topTags.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Top Tags</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      {selectedStats.topTags.slice(0, 3).map((tag) => (
                        <div key={tag.id} className="flex items-center justify-between text-sm">
                          <span>{tag.name}</span>
                          <span className="text-muted-foreground">{tag.count}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {selectedStats.topPeople && selectedStats.topPeople.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Top People</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-1">
                      {selectedStats.topPeople.slice(0, 3).map((person) => (
                        <div key={person.id} className="flex items-center justify-between text-sm">
                          <span>{person.name}</span>
                          <span className="text-muted-foreground">{person.count}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {selectedStats.topProjects && selectedStats.topProjects.length > 0 ? (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Top Projects</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {selectedStats.topProjects.map((project) => (
                        <button
                          key={project.id}
                          onClick={() => router.push(`/projects/${project.id}`)}
                          className="w-full flex items-center justify-between text-sm p-2 rounded-lg hover:bg-accent transition-colors text-left"
                        >
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <div
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: project.color || "#3b82f6" }}
                            />
                            <span className="truncate">{project.name}</span>
                          </div>
                          <div className="flex items-center gap-3 shrink-0 ml-2">
                            <span className="text-muted-foreground">{project.entryCount}</span>
                            {project.openTasksCount > 0 && (
                              <span className="text-xs text-muted-foreground">
                                {project.openTasksCount} open
                              </span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm font-medium">Top Projects</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-muted-foreground text-center py-2">
                      No projects used this week.{" "}
                      <button
                        onClick={() => router.push("/projects")}
                        className="text-primary hover:underline"
                      >
                        Assign entries to projects
                      </button>
                      {" "}to see insights here.
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* View in Timeline Button */}
          {selectedExisting && (
            <Button
              variant="outline"
              className="w-full gap-2"
              onClick={() => router.push("/timeline")}
            >
              <ExternalLink className="size-4" />
              View in Timeline
            </Button>
          )}
        </div>
      </div>

      {/* Regenerate Confirmation Dialog */}
      {weeklySummary && (
        <AlertDialog open={showRegenerateDialog} onOpenChange={setShowRegenerateDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Regenerate weekly review?</AlertDialogTitle>
              <AlertDialogDescription>
                This will overwrite the existing summary for this week.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isGenerating}>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating ? (
                  <>
                    <Loader2 className="size-4 animate-spin mr-2" />
                    Regenerating...
                  </>
                ) : (
                  "Regenerate"
                )}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Entry Detail Drawer */}
      <EntryDetailDrawer
        entry={selectedEntry}
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onEntryClick={(entry) => {
          setSelectedEntry(entry)
          setIsDrawerOpen(true)
        }}
      />
    </div>
  )
}


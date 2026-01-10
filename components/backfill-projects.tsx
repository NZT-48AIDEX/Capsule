"use client"

import * as React from "react"
import { listProjects } from "@/app/actions/projects"
import { getAllTags } from "@/app/actions/tags"
import { backfillProjectsByTags } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TagPicker } from "@/components/tag-picker"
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
import { Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import { toUserMessage } from "@/lib/safe-error"

interface Project {
  id: string
  name: string
  color: string | null
}

interface Tag {
  id: string
  name: string
  color: string | null
}

interface ProjectMapping {
  projectId: string
  tagIds: string[]
}

interface BackfillReport {
  projectId: string
  projectName: string
  entriesUpdated: number
}

export function BackfillProjects() {
  const [projects, setProjects] = React.useState<Project[]>([])
  const [tags, setTags] = React.useState<Tag[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [mappings, setMappings] = React.useState<Map<string, string[]>>(new Map())
  const [showConfirmDialog, setShowConfirmDialog] = React.useState(false)
  const [isApplying, setIsApplying] = React.useState(false)
  const [report, setReport] = React.useState<BackfillReport[] | null>(null)

  React.useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    const [projectsResult, tagsResult] = await Promise.all([
      listProjects(),
      getAllTags(),
    ])

    if (projectsResult.success) {
      setProjects(projectsResult.projects.map((p) => ({ id: p.id, name: p.name, color: p.color })))
    }
    if (tagsResult.success) {
      setTags(tagsResult.tags)
    }
    setIsLoading(false)
  }

  const handleTagSelectionChange = (projectId: string, tagIds: string[]) => {
    setMappings((prev) => {
      const next = new Map(prev)
      next.set(projectId, tagIds)
      return next
    })
    // Clear report when mappings change
    setReport(null)
  }

  const handleApply = async () => {
    setIsApplying(true)
    try {
      // Build mapping array
      const mappingArray: ProjectMapping[] = []
      mappings.forEach((tagIds, projectId) => {
        if (tagIds.length > 0) {
          mappingArray.push({ projectId, tagIds })
        }
      })

      if (mappingArray.length === 0) {
        toast.error("Please select at least one tag mapping")
        setIsApplying(false)
        setShowConfirmDialog(false)
        return
      }

      const result = await backfillProjectsByTags(mappingArray)

      if (result.success && result.report) {
        setReport(result.report)
        toast.success("Projects backfilled successfully!")
        // Clear mappings after successful apply
        setMappings(new Map())
      } else {
        toast.error(toUserMessage(result.error, "Failed to backfill projects"))
      }
    } catch (error) {
      console.error("Error applying backfill:", error)
      toast.error(toUserMessage(error, "An unexpected error occurred"))
    } finally {
      setIsApplying(false)
      setShowConfirmDialog(false)
    }
  }

  const totalMappings = Array.from(mappings.values()).reduce((sum, tagIds) => sum + tagIds.length, 0)

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">Backfill Projects</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Assign projects to existing entries based on tag mappings.
          </p>
        </div>
        <div className="text-sm text-muted-foreground">Loading...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Backfill Projects</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Assign projects to existing entries based on tag mappings. Only entries without a project
          will be updated.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">
            No projects found.{" "}
            <a href="/projects" className="text-primary hover:underline">
              Create a project
            </a>{" "}
            first.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {projects.map((project) => {
              const selectedTagIds = mappings.get(project.id) || []
              return (
                <Card key={project.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-4 w-4 rounded-full shrink-0"
                        style={{ backgroundColor: project.color || "#3b82f6" }}
                      />
                      <CardTitle className="text-sm font-medium">{project.name}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <label className="text-sm text-muted-foreground">
                        Select tags that should map to this project:
                      </label>
                      <TagPicker
                        selectedTagIds={selectedTagIds}
                        onSelectionChange={(tagIds) => handleTagSelectionChange(project.id, tagIds)}
                      />
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>

          <div className="flex items-center justify-between pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              {totalMappings > 0 ? (
                <>
                  {totalMappings} tag{totalMappings === 1 ? "" : "s"} mapped across{" "}
                  {Array.from(mappings.values()).filter((tagIds) => tagIds.length > 0).length}{" "}
                  project{Array.from(mappings.values()).filter((tagIds) => tagIds.length > 0).length === 1 ? "" : "s"}
                </>
              ) : (
                "No tag mappings selected"
              )}
            </div>
            <Button
              onClick={() => setShowConfirmDialog(true)}
              disabled={totalMappings === 0 || isApplying}
            >
              Apply Mapping
            </Button>
          </div>

          {report && report.length > 0 && (
            <Card className="border-green-500/20 bg-green-500/5">
              <CardHeader>
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-green-600" />
                  Backfill Complete
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {report.map((item) => (
                    <div key={item.projectId} className="flex items-center justify-between text-sm">
                      <span>{item.projectName}</span>
                      <span className="text-muted-foreground">
                        {item.entriesUpdated} {item.entriesUpdated === 1 ? "entry" : "entries"} updated
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t text-xs text-muted-foreground">
                    Total: {report.reduce((sum, item) => sum + item.entriesUpdated, 0)} entries updated
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirm Backfill</AlertDialogTitle>
            <AlertDialogDescription>
              This will assign projects to entries that:
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Have any of the selected tags</li>
                <li>Currently have no project assigned</li>
              </ul>
              <p className="mt-3 font-medium">
                This action will not overwrite existing project assignments.
              </p>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isApplying}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleApply} disabled={isApplying}>
              {isApplying ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Applying...
                </>
              ) : (
                "Apply Mapping"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}


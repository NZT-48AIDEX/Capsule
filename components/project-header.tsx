"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { deleteProject } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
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
import { EditProjectModal } from "@/components/edit-project-modal"
import { QuickAddEntryModal } from "@/components/quick-add-entry-modal"
import { Pencil, Trash2, Plus, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface ProjectHeaderProps {
  project: {
    id: string
    name: string
    color: string | null
    description: string | null
  }
}

export function ProjectHeader({ project }: ProjectHeaderProps) {
  const router = useRouter()
  const [isEditOpen, setIsEditOpen] = React.useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = React.useState(false)
  const [isQuickAddOpen, setIsQuickAddOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const color = project.color || "#3b82f6"

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const result = await deleteProject({ id: project.id })

      if (result.success) {
        toast.success("Project deleted successfully")
        router.push("/projects")
        router.refresh()
      } else {
        toast.error("Failed to delete project", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
        setIsDeleteOpen(false)
      }
    } catch (error) {
      console.error("Error deleting project:", error)
      toast.error("Failed to delete project", {
        description: "An unexpected error occurred.",
      })
      setIsDeleteOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <div className="mb-8">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1 min-w-0">
            <div
              className="h-6 w-6 rounded-full shrink-0 mt-1"
              style={{ backgroundColor: color }}
            />
            <div className="flex-1 min-w-0">
              <h1 className="text-3xl font-semibold tracking-tight">{project.name}</h1>
              {project.description && (
                <p className="mt-2 text-muted-foreground">{project.description}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsQuickAddOpen(true)}
              className="gap-2"
            >
              <Plus className="size-4" />
              Quick Add Entry
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditOpen(true)}
              className="gap-2"
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(true)}
              className="gap-2 text-destructive hover:text-destructive"
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      <EditProjectModal
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        project={project}
      />

      {/* Quick Add Modal */}
      <QuickAddEntryModal
        open={isQuickAddOpen}
        onOpenChange={setIsQuickAddOpen}
        projectId={project.id}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Project?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the project and detach all entries from it. Entries will not be
              deleted, but they will no longer be associated with this project. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                "Delete Project"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}


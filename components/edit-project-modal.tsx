"use client"

import * as React from "react"
import { updateProject } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const colorPresets = [
  { name: "Blue", value: "#3b82f6" },
  { name: "Green", value: "#10b981" },
  { name: "Orange", value: "#f59e0b" },
  { name: "Purple", value: "#8b5cf6" },
  { name: "Red", value: "#ef4444" },
  { name: "Pink", value: "#ec4899" },
  { name: "Cyan", value: "#06b6d4" },
  { name: "Yellow", value: "#eab308" },
]

interface EditProjectModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: {
    id: string
    name: string
    color: string | null
    description: string | null
  }
}

export function EditProjectModal({ open, onOpenChange, project }: EditProjectModalProps) {
  const router = useRouter()
  const [name, setName] = React.useState(project.name)
  const [color, setColor] = React.useState<string | undefined>(project.color || undefined)
  const [description, setDescription] = React.useState(project.description || "")
  const [isUpdating, setIsUpdating] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setName(project.name)
      setColor(project.color || undefined)
      setDescription(project.description || "")
    }
  }, [open, project])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error("Project name is required")
      return
    }

    setIsUpdating(true)
    try {
      const result = await updateProject({
        id: project.id,
        name: name.trim(),
        color: color || undefined,
        description: description.trim() || undefined,
      })

      if (result.success) {
        toast.success("Project updated successfully!")
        onOpenChange(false)
        router.refresh()
      } else {
        toast.error("Failed to update project", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
      }
    } catch (error) {
      console.error("Error updating project:", error)
      toast.error("Failed to update project", {
        description: "An unexpected error occurred.",
      })
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>Update project details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project name"
                required
                disabled={isUpdating}
              />
            </div>

            {/* Color Picker */}
            <div className="space-y-2">
              <Label>Color</Label>
              <div className="flex flex-wrap gap-2">
                {colorPresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => setColor(color === preset.value ? undefined : preset.value)}
                    disabled={isUpdating}
                    className={`
                      h-10 w-10 rounded-md border-2 transition-all
                      ${
                        color === preset.value
                          ? "border-foreground scale-110"
                          : "border-border hover:border-foreground/50"
                      }
                    `}
                    style={{ backgroundColor: preset.value }}
                    aria-label={preset.name}
                  />
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional project description"
                rows={3}
                disabled={isUpdating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isUpdating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isUpdating || !name.trim()}>
              {isUpdating ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Project"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


"use client"

import * as React from "react"
import { createProject } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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

interface NewProjectModalProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: React.ReactNode
}

export function NewProjectModal({ open: openProp, onOpenChange: onOpenChangeProp, trigger }: NewProjectModalProps) {
  const router = useRouter()
  const [internalOpen, setInternalOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [color, setColor] = React.useState<string | undefined>(undefined)
  const [description, setDescription] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : internalOpen
  const onOpenChange = isControlled ? onOpenChangeProp! : setInternalOpen

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error("Project name is required")
      return
    }

    setIsCreating(true)
    try {
      const result = await createProject({
        name: name.trim(),
        color: color || undefined,
        description: description.trim() || undefined,
      })

      if (result.success) {
        toast.success("Project created successfully!")
        // Reset form
        setName("")
        setColor(undefined)
        setDescription("")
        onOpenChange(false)
        router.refresh()
      } else {
        toast.error("Failed to create project", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
      }
    } catch (error) {
      console.error("Error creating project:", error)
      toast.error("Failed to create project", {
        description: "An unexpected error occurred.",
      })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New Project</DialogTitle>
          <DialogDescription>Create a new project to organize your entries.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project name"
                required
                disabled={isCreating}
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
                    disabled={isCreating}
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
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional project description"
                rows={3}
                disabled={isCreating}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating || !name.trim()}>
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create Project"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


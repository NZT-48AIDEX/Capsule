"use client"

import * as React from "react"
import { createEntry } from "@/app/actions/entries"
import { setEntryProject } from "@/app/actions/projects"
import { EntryType } from "@prisma/client"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Loader2, Plus } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface QuickAddEntryModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  projectId: string
}

export function QuickAddEntryModal({ open, onOpenChange, projectId }: QuickAddEntryModalProps) {
  const router = useRouter()
  const [type, setType] = React.useState<EntryType>(EntryType.NOTE)
  const [title, setTitle] = React.useState("")
  const [content, setContent] = React.useState("")
  const [url, setUrl] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setType(EntryType.NOTE)
      setTitle("")
      setContent("")
      setUrl("")
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    setIsCreating(true)
    try {
      // Create entry
      const result = await createEntry({
        type,
        title: title.trim() || undefined,
        content: content.trim() || undefined,
        url: url.trim() || undefined,
        tagIds: [],
        personIds: [],
      })

      if (result.success && result.entry) {
        // Attach to project
        await setEntryProject({
          entryId: result.entry.id,
          projectId,
        })

        toast.success("Entry added to project!")
        onOpenChange(false)
        router.refresh()
      } else {
        toast.error("Failed to create entry", {
          description: typeof result.error === "string" ? result.error : "Please try again.",
        })
      }
    } catch (error) {
      console.error("Error creating entry:", error)
      toast.error("Failed to create entry", {
        description: "An unexpected error occurred.",
      })
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Quick Add Entry</DialogTitle>
          <DialogDescription>Add a new entry to this project.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Type */}
            <div className="space-y-2">
              <Label htmlFor="entry-type">Type</Label>
              <Select value={type} onValueChange={(value) => setType(value as EntryType)}>
                <SelectTrigger id="entry-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={EntryType.NOTE}>Note</SelectItem>
                  <SelectItem value={EntryType.TASK}>Task</SelectItem>
                  <SelectItem value={EntryType.LINK}>Link</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="entry-title">Title</Label>
              <Input
                id="entry-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Entry title"
                disabled={isCreating}
              />
            </div>

            {/* Content or URL based on type */}
            {type === EntryType.LINK ? (
              <div className="space-y-2">
                <Label htmlFor="entry-url">URL</Label>
                <Input
                  id="entry-url"
                  type="url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://..."
                  disabled={isCreating}
                />
              </div>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="entry-content">Content</Label>
                <Textarea
                  id="entry-content"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Entry content"
                  rows={4}
                  disabled={isCreating}
                />
              </div>
            )}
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
            <Button type="submit" disabled={isCreating}>
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Plus className="mr-2 size-4" />
                  Add Entry
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}


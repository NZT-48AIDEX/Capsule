"use client"

import * as React from "react"
import { Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { createTag, getAllTags } from "@/app/actions/tags"
import { cn } from "@/lib/utils"

interface Tag {
  id: string
  name: string
  color?: string | null
}

interface TagPickerProps {
  selectedTagIds: string[]
  onSelectionChange: (tagIds: string[]) => void
}

export function TagPicker({ selectedTagIds, onSelectionChange }: TagPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [tags, setTags] = React.useState<Tag[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [newTagName, setNewTagName] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  React.useEffect(() => {
    loadTags()
  }, [])

  const loadTags = async () => {
    setIsLoading(true)
    const result = await getAllTags()
    if (result.success) {
      setTags(result.tags)
    }
    setIsLoading(false)
  }

  const handleCreateTag = async () => {
    if (!newTagName.trim()) return

    setIsCreating(true)
    const result = await createTag({ name: newTagName.trim() })
    if (result.success && result.tag) {
      setTags((prev) => [...prev, result.tag!])
      onSelectionChange([...selectedTagIds, result.tag.id])
      setNewTagName("")
    }
    setIsCreating(false)
  }

  const toggleTag = (tagId: string) => {
    if (selectedTagIds.includes(tagId)) {
      onSelectionChange(selectedTagIds.filter((id) => id !== tagId))
    } else {
      onSelectionChange([...selectedTagIds, tagId])
    }
  }

  const selectedTags = tags.filter((tag) => selectedTagIds.includes(tag.id))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {selectedTags.map((tag) => (
          <div
            key={tag.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-sm"
          >
            <span>{tag.name}</span>
            <button
              type="button"
              onClick={() => toggleTag(tag.id)}
              className="hover:text-destructive"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              + Add Tags
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Select Tags</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Create new tag..."
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleCreateTag()
                    }
                  }}
                />
                <Button
                  type="button"
                  onClick={handleCreateTag}
                  disabled={!newTagName.trim() || isCreating}
                  size="sm"
                >
                  Create
                </Button>
              </div>
              <Command>
                <CommandInput placeholder="Search tags..." />
                <CommandList>
                  {isLoading ? (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      Loading...
                    </div>
                  ) : tags.length === 0 ? (
                    <CommandEmpty>No tags found.</CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {tags.map((tag) => {
                        const isSelected = selectedTagIds.includes(tag.id)
                        return (
                          <CommandItem
                            key={tag.id}
                            onSelect={() => toggleTag(tag.id)}
                            className="flex items-center gap-2"
                          >
                            <div
                              className={cn(
                                "flex size-4 items-center justify-center rounded border",
                                isSelected && "bg-primary border-primary"
                              )}
                            >
                              {isSelected && <Check className="size-3 text-primary-foreground" />}
                            </div>
                            <span>{tag.name}</span>
                            {tag.color && (
                              <div
                                className="ml-auto size-3 rounded-full"
                                style={{ backgroundColor: tag.color }}
                              />
                            )}
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}


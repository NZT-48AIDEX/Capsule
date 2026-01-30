"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { EntryType } from "@/lib/types"
import { createEntry } from "@/app/actions/entries"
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
import { TagPicker } from "@/components/tag-picker"
import { PeoplePicker } from "@/components/people-picker"
import { ProjectPicker } from "@/components/project-picker"
import { toast } from "sonner"
import { Check } from "lucide-react"

const entrySchema = z.object({
  type: z.enum(["NOTE", "LINK", "SCREENSHOT", "VOICE", "TASK", "REFLECTION", "WEEKLY_REFLECTION"]),
  title: z.string().optional(),
  content: z.string().optional(),
  url: z.string().url().optional().or(z.literal("")),
  mood: z.string().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  tagIds: z.array(z.string()),
  personIds: z.array(z.string()),
  projectId: z.string().optional().nullable(),
})

type EntryFormData = z.infer<typeof entrySchema>

export function CaptureForm() {
  const searchParams = useSearchParams()
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isSaved, setIsSaved] = React.useState(false)
  const [selectedTagIds, setSelectedTagIds] = React.useState<string[]>([])
  const [selectedPersonIds, setSelectedPersonIds] = React.useState<string[]>([])
  const [selectedProjectId, setSelectedProjectId] = React.useState<string | null>(null)

  // Get initial type from URL params
  const initialType = React.useMemo(() => {
    const typeParam = searchParams.get("type")
    if (typeParam && Object.values(EntryType).includes(typeParam as EntryType)) {
      return typeParam as EntryType
    }
    return EntryType.NOTE
  }, [searchParams])

  const form = useForm<EntryFormData>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      type: initialType,
      title: "",
      content: "",
      url: "",
      mood: "",
      energy: undefined as number | undefined,
      tagIds: [],
      personIds: [],
      projectId: null,
    },
  })

  // Update form when type changes from URL
  React.useEffect(() => {
    form.setValue("type", initialType)
  }, [initialType, form])

  const entryType = form.watch("type")
  const energy = form.watch("energy")

  const onSubmit = async (data: EntryFormData) => {
    setIsSubmitting(true)
    setIsSaved(false)

    try {
      const result = await createEntry({
        ...data,
        tagIds: selectedTagIds || [],
        personIds: selectedPersonIds || [],
        projectId: selectedProjectId,
      })

      if (result.success) {
        toast.success("Entry saved successfully!")
        setIsSaved(true)
        form.reset()
        setSelectedTagIds([])
        setSelectedPersonIds([])
        setSelectedProjectId(null)

        // Refresh recent captures
        window.dispatchEvent(new Event("refresh-captures"))

        // Clear saved state after 2 seconds
        setTimeout(() => setIsSaved(false), 2000)
      } else {
        const errorMessage =
          typeof result.error === "string"
            ? result.error
            : Array.isArray(result.error)
              ? result.error.map((e: any) => e.message || "Validation error").join(", ")
              : "Failed to save entry"
        toast.error(errorMessage)
      }
    } catch (error) {
      toast.error("An unexpected error occurred")
      console.error("Error submitting form:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
        {/* Entry Type */}
        <div className="space-y-2">
          <Label htmlFor="type">Entry Type</Label>
          <Select
            value={form.watch("type")}
            onValueChange={(value) => form.setValue("type", value as EntryType)}
          >
            <SelectTrigger id="type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={EntryType.NOTE}>Note</SelectItem>
              <SelectItem value={EntryType.LINK}>Link</SelectItem>
              <SelectItem value={EntryType.TASK}>Task</SelectItem>
              <SelectItem value={EntryType.SCREENSHOT}>Screenshot</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <Label htmlFor="title">Title (optional)</Label>
          <Input
            id="title"
            {...form.register("title")}
            placeholder="Enter a title..."
            className="w-full"
          />
          {form.formState.errors.title && (
            <p className="text-sm text-destructive">
              {form.formState.errors.title.message}
            </p>
          )}
        </div>

        {/* URL (only for LINK type) */}
        {entryType === EntryType.LINK && (
          <div className="space-y-2">
            <Label htmlFor="url">URL</Label>
            <Input
              id="url"
              type="url"
              {...form.register("url")}
              placeholder="https://example.com"
              className="w-full"
            />
            {form.formState.errors.url && (
              <p className="text-sm text-destructive">
                {form.formState.errors.url.message}
              </p>
            )}
          </div>
        )}

        {/* Content */}
        <div className="space-y-2">
          <Label htmlFor="content">Content</Label>
          <Textarea
          id="content"
          {...form.register("content")}
          placeholder="Start writing..."
          rows={8}
          className="w-full resize-none"
        />
          {form.formState.errors.content && (
            <p className="text-sm text-destructive">
              {form.formState.errors.content.message}
            </p>
          )}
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
            onSelectionChange={setSelectedProjectId}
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
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>1</span>
                <span className="font-medium">{energy || 5}</span>
                <span>10</span>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="mood">Mood (optional)</Label>
            <Input
              id="mood"
              {...form.register("mood")}
              placeholder="How are you feeling?"
              className="w-full"
            />
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex items-center gap-3 pt-4">
          <Button
            type="submit"
            disabled={isSubmitting}
            className="min-w-32"
          >
            {isSubmitting ? (
              "Saving..."
            ) : isSaved ? (
              <>
                <Check className="mr-2 size-4" />
                Saved
              </>
            ) : (
              "Save Entry"
            )}
          </Button>
          {form.formState.errors.root && (
            <p className="text-sm text-destructive">
              {form.formState.errors.root.message}
            </p>
          )}
        </div>
      </div>
    </form>
  )
}


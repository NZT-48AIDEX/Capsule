"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { BookOpen, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface ReviewReminderProps {
  shouldShow: boolean
  yesterdayEntryCount: number
}

export function ReviewReminder({ shouldShow, yesterdayEntryCount }: ReviewReminderProps) {
  const router = useRouter()
  const [dismissed, setDismissed] = React.useState(false)

  if (!shouldShow || dismissed) {
    return null
  }

  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/10 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <BookOpen className="size-4 text-amber-700 dark:text-amber-400" />
            <h3 className="font-semibold text-sm text-amber-700 dark:text-amber-400">
              Time for your daily review
            </h3>
          </div>
          <p className="text-sm text-muted-foreground mb-3">
            You had {yesterdayEntryCount} entries yesterday. Take a moment to reflect on what mattered.
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/review")}
            className="gap-2"
          >
            <BookOpen className="size-4" />
            Start Review
          </Button>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground transition-colors"
          aria-label="Dismiss"
        >
          <X className="size-4" />
        </button>
      </div>
    </div>
  )
}


"use client"

import * as React from "react"
import { YesterdayFeed } from "@/components/yesterday-feed"
import { DailyReviewForm } from "@/components/daily-review-form"
import { EntryType } from "@prisma/client"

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
  createdAt: Date
  updatedAt?: Date
  isDone?: boolean
  doneAt?: Date | null
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

interface ReviewPageClientProps {
  entries: Entry[]
  yesterdayKey: string
  initialDraft?: {
    id: string
    mattered: string
    unresolved: string
    next: string
    linkedEntryIds: string[]
    updatedAt: Date
    createdAt: Date
  } | null
  hasReflection?: boolean
  reflectionId?: string | null
}

export function ReviewPageClient({ entries, yesterdayKey, initialDraft, hasReflection, reflectionId }: ReviewPageClientProps) {
  const [selectedEntryIds, setSelectedEntryIds] = React.useState<string[]>(
    initialDraft?.linkedEntryIds || []
  )

  return (
    <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
      {/* Left: Yesterday Feed */}
      <div className="lg:col-span-1 order-2 lg:order-1">
        <div className="rounded-xl sm:rounded-2xl border border-border bg-card p-4 sm:p-6">
          <h2 className="mb-4 text-base sm:text-lg font-semibold">Yesterday Feed</h2>
          <YesterdayFeed 
            entries={entries} 
            yesterdayKey={yesterdayKey}
            onSelectionChange={setSelectedEntryIds}
            initialSelectedIds={initialDraft?.linkedEntryIds || []}
          />
        </div>
      </div>

      {/* Right: Daily Review Form */}
      <div className="lg:col-span-1 order-1 lg:order-2">
        <div className="rounded-xl sm:rounded-2xl border border-border bg-card p-4 sm:p-6">
          <h2 className="mb-4 text-base sm:text-lg font-semibold">Daily Review</h2>
          <DailyReviewForm 
            yesterdayKey={yesterdayKey}
            selectedEntryIds={selectedEntryIds}
            initialDraft={initialDraft}
            hasReflection={hasReflection}
            reflectionId={reflectionId}
          />
        </div>
      </div>
    </div>
  )
}


import { Suspense } from "react"
import { getEntriesForDay, getOrCreateDraft, getReviewStreak, getReflectionForYesterday } from "@/app/actions/daily-review"
import { getYesterdayDayKey } from "@/lib/utils"
import { format } from "date-fns"
import { ReviewPageClient } from "@/components/review-page-client"
import { Skeleton } from "@/components/ui/skeleton"

function ReviewPageSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Left: Yesterday Feed Skeleton */}
      <div className="lg:col-span-1">
        <div className="rounded-2xl border border-border bg-card p-6">
          <Skeleton className="h-7 w-32 mb-4" />
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>

      {/* Right: Daily Review Form Skeleton */}
      <div className="lg:col-span-1">
        <div className="rounded-2xl border border-border bg-card p-6">
          <Skeleton className="h-7 w-32 mb-4" />
          <div className="space-y-6">
            <Skeleton className="h-12 w-full rounded-lg" />
            <div className="space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
        </div>
      </div>
    </div>
  )
}

async function ReviewContent() {
  const yesterdayKey = getYesterdayDayKey()
  const [entriesResult, draftResult, reflectionResult] = await Promise.all([
    getEntriesForDay(yesterdayKey),
    getOrCreateDraft(yesterdayKey),
    getReflectionForYesterday(yesterdayKey),
  ])
  
  const entries = entriesResult.success ? entriesResult.entries : []
  const draft = draftResult.success ? draftResult.draft : null
  const hasReflection = reflectionResult.success && reflectionResult.reflection !== null
  const reflectionId = hasReflection ? reflectionResult.reflection?.id : null

  return (
    <ReviewPageClient 
      entries={entries} 
      yesterdayKey={yesterdayKey} 
      initialDraft={draft}
      hasReflection={hasReflection}
      reflectionId={reflectionId}
    />
  )
}

export default async function ReviewPage() {
  const yesterdayKey = getYesterdayDayKey()
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const formattedDate = format(yesterdayDate, "EEEE, MMMM d, yyyy")

  const streakResult = await getReviewStreak()
  const currentStreak = streakResult.success ? streakResult.currentStreak : 0

  // Generate encouragement message
  let encouragementMessage = ""
  if (currentStreak === 0) {
    encouragementMessage = "Start building your review habit today!"
  } else if (currentStreak === 1) {
    encouragementMessage = "Great start! Keep it going."
  } else if (currentStreak < 7) {
    encouragementMessage = `You're on a ${currentStreak}-day streak! Keep it up.`
  } else if (currentStreak < 30) {
    encouragementMessage = `Amazing ${currentStreak}-day streak! You're building a powerful habit.`
  } else {
    encouragementMessage = `Incredible ${currentStreak}-day streak! You're a review champion.`
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Daily Review</h1>
              <p className="mt-2 text-sm sm:text-base text-muted-foreground">
                Review yesterday ({formattedDate}) and plan for today
              </p>
              {currentStreak > 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  🔥 {currentStreak}-day streak • {encouragementMessage}
                </p>
              )}
              {currentStreak === 0 && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {encouragementMessage}
                </p>
              )}
            </div>
          </div>
        </div>

        <Suspense fallback={<ReviewPageSkeleton />}>
          <ReviewContent />
        </Suspense>
      </div>
    </div>
  )
}


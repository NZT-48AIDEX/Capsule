import { Suspense } from "react"
import { getDailyReflectionsForWeek, getExistingWeeklyReflection, getWeekStats, getWeeklyUnresolvedItems } from "@/app/actions/weekly-review"
import { getCurrentWeekKey, getCurrentWeekRange, getPreviousWeekKey, getWeekRange, getTodayDayKey } from "@/lib/utils"
import { format, parseISO, differenceInDays } from "date-fns"
import { WeeklyReviewClient } from "@/components/weekly-review-client"
import { Skeleton } from "@/components/ui/skeleton"

function WeeklyReviewSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-6 w-32" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-1">
          <div className="rounded-2xl border border-border bg-card p-6">
            <Skeleton className="h-7 w-48 mb-4" />
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          </div>
        </div>
        <div className="lg:col-span-1 space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <Skeleton className="h-7 w-32 mb-4" />
            <Skeleton className="h-32 w-full" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function parseWeekKeyToDates(weekKey: string): { weekStartDate: Date; weekEndDate: Date } {
  const match = weekKey.match(/^(\d{4})-W(\d{1,2})$/)
  if (!match) {
    const weekRange = getCurrentWeekRange()
    return {
      weekStartDate: parseISO(weekRange.startDayKey),
      weekEndDate: parseISO(weekRange.endDayKey),
    }
  }

  const yearNum = parseInt(match[1], 10)
  const weekNumInt = parseInt(match[2], 10)
  const jan4 = new Date(yearNum, 0, 4)
  const jan4Day = jan4.getDay() || 7
  const jan4Monday = new Date(jan4)
  jan4Monday.setDate(4 - jan4Day + 1)
  const targetThursday = new Date(jan4Monday)
  targetThursday.setDate(jan4Monday.getDate() + (weekNumInt - 1) * 7 + 3)
  const range = getWeekRange(targetThursday)
  return {
    weekStartDate: parseISO(range.startDayKey),
    weekEndDate: parseISO(range.endDayKey),
  }
}

function getWeekDayKeys(weekRange: { startDayKey: string; endDayKey: string }): string[] {
  const weekDayKeys: string[] = []
  const startDate = new Date(parseISO(weekRange.startDayKey))
  const endDate = new Date(parseISO(weekRange.endDayKey))
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    weekDayKeys.push(`${year}-${month}-${day}`)
  }
  return weekDayKeys
}

async function WeeklyReviewContent({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>
}) {
  const params = await searchParams
  const weekParam = params?.week?.toUpperCase()
  const selectedWeek = weekParam === "LAST" ? "LAST" : "THIS"

  const thisWeekKey = getCurrentWeekKey()
  const lastWeekKey = getPreviousWeekKey()
  const thisWeekRange = getCurrentWeekRange()
  
  // Calculate last week range
  const lastWeekDates = parseWeekKeyToDates(lastWeekKey)
  const lastWeekRange = getWeekRange(lastWeekDates.weekStartDate)

  // Fetch data for both weeks in parallel
  const [
    thisWeekReflectionsResult,
    thisWeekExistingResult,
    lastWeekReflectionsResult,
    lastWeekExistingResult,
  ] = await Promise.all([
    getDailyReflectionsForWeek(thisWeekKey),
    getExistingWeeklyReflection(thisWeekKey),
    getDailyReflectionsForWeek(lastWeekKey),
    getExistingWeeklyReflection(lastWeekKey),
  ])

  const thisWeekReflections = thisWeekReflectionsResult.success ? thisWeekReflectionsResult.reflections : []
  const thisWeekExisting = thisWeekExistingResult.success ? thisWeekExistingResult.weeklyReflection : null
  const lastWeekReflections = lastWeekReflectionsResult.success ? lastWeekReflectionsResult.reflections : []
  const lastWeekExisting = lastWeekExistingResult.success ? lastWeekExistingResult.weeklyReflection : null

  // Handle errors - log but don't throw
  if (!thisWeekReflectionsResult.success) {
    console.error("Error fetching this week's daily reflections:", thisWeekReflectionsResult.error)
  }
  if (!thisWeekExistingResult.success) {
    console.error("Error fetching this week's existing weekly reflection:", thisWeekExistingResult.error)
  }
  if (!lastWeekReflectionsResult.success) {
    console.error("Error fetching last week's daily reflections:", lastWeekReflectionsResult.error)
  }
  if (!lastWeekExistingResult.success) {
    console.error("Error fetching last week's existing weekly reflection:", lastWeekExistingResult.error)
  }

  // Get week dayKeys for stats
  const thisWeekDayKeys = getWeekDayKeys(thisWeekRange)
  const lastWeekDayKeys = getWeekDayKeys(lastWeekRange)

  // Fetch stats and unresolved items for both weeks
  const [thisWeekStatsResult, lastWeekStatsResult, thisWeekUnresolvedResult, lastWeekUnresolvedResult] = await Promise.all([
    getWeekStats(thisWeekDayKeys),
    getWeekStats(lastWeekDayKeys),
    getWeeklyUnresolvedItems(thisWeekKey),
    getWeeklyUnresolvedItems(lastWeekKey),
  ])

  const thisWeekStats = thisWeekStatsResult.success ? thisWeekStatsResult.stats : null
  const lastWeekStats = lastWeekStatsResult.success ? lastWeekStatsResult.stats : null
  const thisWeekUnresolved = thisWeekUnresolvedResult.success ? thisWeekUnresolvedResult.items : []
  const lastWeekUnresolved = lastWeekUnresolvedResult.success ? lastWeekUnresolvedResult.items : []

  // Format week ranges
  const thisWeekDates = parseWeekKeyToDates(thisWeekKey)
  const lastWeekDatesFormatted = parseWeekKeyToDates(lastWeekKey)
  const thisWeekRangeFormatted = `${format(thisWeekDates.weekStartDate, "MMM d")}–${format(thisWeekDates.weekEndDate, "MMM d")}`
  const lastWeekRangeFormatted = `${format(lastWeekDatesFormatted.weekStartDate, "MMM d")}–${format(lastWeekDatesFormatted.weekEndDate, "MMM d")}`

  // Determine which week's data to use based on selection
  const selectedWeekKey = selectedWeek === "LAST" ? lastWeekKey : thisWeekKey
  const selectedWeekRange = selectedWeek === "LAST" ? lastWeekRangeFormatted : thisWeekRangeFormatted
  const selectedReflections = selectedWeek === "LAST" ? lastWeekReflections : thisWeekReflections
  const selectedExisting = selectedWeek === "LAST" ? lastWeekExisting : thisWeekExisting
  const selectedStats = selectedWeek === "LAST" ? lastWeekStats : thisWeekStats
  const selectedWeekDayKeys = selectedWeek === "LAST" ? lastWeekDayKeys : thisWeekDayKeys
  const selectedUnresolved = selectedWeek === "LAST" ? lastWeekUnresolved : thisWeekUnresolved

  // Calculate week progress
  const isCurrentWeekSelected = selectedWeek === "THIS"
  const selectedWeekRangeObj = selectedWeek === "LAST" ? lastWeekRange : thisWeekRange
  const selectedWeekStartDate = parseISO(selectedWeekRangeObj.startDayKey)
  const today = new Date()
  const todayDayKey = getTodayDayKey()
  const todayDate = parseISO(todayDayKey)
  
  // Calculate days elapsed in week (clamp 1-7)
  const daysElapsedInWeek = Math.max(1, Math.min(7, differenceInDays(todayDate, selectedWeekStartDate) + 1))
  const isWeekInProgress = isCurrentWeekSelected && daysElapsedInWeek < 7

  return (
    <WeeklyReviewClient
      thisWeekKey={thisWeekKey}
      thisWeekRange={thisWeekRangeFormatted}
      thisWeekReflections={thisWeekReflections}
      thisWeekExisting={thisWeekExisting}
      thisWeekStats={thisWeekStats}
      thisWeekDayKeys={thisWeekDayKeys}
      lastWeekKey={lastWeekKey}
      lastWeekRange={lastWeekRangeFormatted}
      lastWeekReflections={lastWeekReflections}
      lastWeekExisting={lastWeekExisting}
      lastWeekStats={lastWeekStats}
      lastWeekDayKeys={lastWeekDayKeys}
      selectedWeek={selectedWeek}
      selectedWeekKey={selectedWeekKey}
      selectedWeekRange={selectedWeekRange}
      selectedReflections={selectedReflections}
      selectedExisting={selectedExisting}
      selectedStats={selectedStats}
      selectedWeekDayKeys={selectedWeekDayKeys}
      selectedUnresolved={selectedUnresolved}
      selectedWeekKey={selectedWeekKey}
      isWeekInProgress={isWeekInProgress}
      daysElapsedInWeek={daysElapsedInWeek}
    />
  )
}

export default async function WeeklyReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>
}) {
  return (
    <div className="p-8">
      <Suspense fallback={<WeeklyReviewSkeleton />}>
        <WeeklyReviewContent searchParams={searchParams} />
      </Suspense>
    </div>
  )
}


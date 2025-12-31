import { getTodayStats, getTodayEntries, getTodayFilters } from "@/app/actions/dashboard"
import { getReflectionForYesterday, hasTodayReflection, getDayEntryCount, getReviewStreak, getLatestReflection } from "@/app/actions/daily-review"
import { hasDailyReflectionsInCurrentWeek } from "@/app/actions/weekly-review"
import { getYesterdayDayKey } from "@/lib/utils"
import { DashboardStats } from "@/components/dashboard-stats"
import { QuickActions } from "@/components/quick-actions"
import { TodayDashboard } from "@/components/today-dashboard"
import { OpenLoops } from "@/components/open-loops"
import { ReviewButton } from "@/components/review-button"
import { ReviewReminder } from "@/components/review-reminder"
import { ReviewStreakCard } from "@/components/review-streak-card"
import { YesterdayHighlight } from "@/components/yesterday-highlight"
import { WeeklyReviewCTA } from "@/components/weekly-review-cta"
import { format } from "date-fns"

export default async function Dashboard() {
  const yesterdayKey = getYesterdayDayKey()
  
  const [statsResult, entriesResult, filtersResult, reflectionResult, todayReflectionResult, yesterdayCountResult, streakResult, latestReflectionResult, weeklyReflectionsResult] = await Promise.all([
    getTodayStats(),
    getTodayEntries(),
    getTodayFilters(),
    getReflectionForYesterday(yesterdayKey),
    hasTodayReflection(),
    getDayEntryCount(yesterdayKey),
    getReviewStreak(),
    getLatestReflection(),
    hasDailyReflectionsInCurrentWeek(),
  ])

  const stats = statsResult.success ? statsResult.stats : {
    entriesToday: 0,
    tasksToday: 0,
    uniqueTagsToday: 0,
  }

  const entries = entriesResult.success ? entriesResult.entries : []
  const tags = filtersResult.success ? filtersResult.tags : []
  const people = filtersResult.success ? filtersResult.people : []

  // Check if yesterday has a reflection saved today
  const hasReflectionForYesterday = reflectionResult.success && reflectionResult.reflection !== null
  const reflectionId = hasReflectionForYesterday ? reflectionResult.reflection?.id : null
  const hasReflectionToday = todayReflectionResult.success && todayReflectionResult.hasReflection
  const yesterdayEntryCount = yesterdayCountResult.success ? yesterdayCountResult.count : 0
  const currentStreak = streakResult.success ? streakResult.currentStreak : 0
  const latestReflection = latestReflectionResult.success ? latestReflectionResult.reflection : null
  const highlight = latestReflectionResult.success ? latestReflectionResult.highlight : null
  const hasWeeklyReflections = weeklyReflectionsResult

  const today = new Date()
  const formattedDate = format(today, "EEEE, MMMM d, yyyy")
  
  // Check if it's after 6pm local time
  const currentHour = today.getHours()
  const isAfter6PM = currentHour >= 18
  const shouldShowReminder = isAfter6PM && !hasReflectionToday && yesterdayEntryCount >= 3

  // Check if it's Saturday (6) or Sunday (0)
  const dayOfWeek = today.getDay()
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
  const shouldShowWeeklyCTA = isWeekend && hasWeeklyReflections

  return (
    <div className="p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Today</h1>
            <p className="mt-2 text-muted-foreground">{formattedDate}</p>
          </div>
          <ReviewButton 
            hasReflection={hasReflectionForYesterday} 
            reflectionId={reflectionId}
          />
        </div>

        {/* Reminder Card */}
        {shouldShowReminder && (
          <div className="mb-8">
            <ReviewReminder 
              shouldShow={shouldShowReminder}
              yesterdayEntryCount={yesterdayEntryCount}
            />
          </div>
        )}

        {/* Stats Cards */}
        <div className="mb-8">
          <DashboardStats stats={stats} />
        </div>

        {/* Review Streak Card */}
        <div className="mb-8">
          <ReviewStreakCard currentStreak={currentStreak} />
        </div>

        {/* Yesterday's Highlight */}
        <div className="mb-8">
          <YesterdayHighlight reflection={latestReflection} highlight={highlight} />
        </div>

        {/* Weekly Review CTA (Saturday/Sunday only) */}
        {shouldShowWeeklyCTA && (
          <div className="mb-8">
            <WeeklyReviewCTA hasReflections={hasWeeklyReflections} />
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-8">
          <QuickActions />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main Feed */}
          <div className="lg:col-span-2">
            <TodayDashboard
              initialEntries={entries as any}
              tags={tags}
              people={people}
            />
          </div>

          {/* Open Loops Sidebar */}
          <div className="lg:col-span-1">
            <OpenLoops />
          </div>
        </div>
      </div>
    </div>
  )
}

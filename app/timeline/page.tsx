import { getTimelineDays } from "@/app/actions/timeline"
import { TimelineFeed } from "@/components/timeline-feed"
import { TimelineJump } from "@/components/timeline-jump"

export default async function Timeline() {
  const result = await getTimelineDays(7)

  const initialDays = result.success ? result.days : []
  const initialHasMore = result.success ? result.hasMore : false

  return (
    <div className="p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Timeline</h1>
          <p className="mt-2 text-muted-foreground">
            View your captures grouped by day in chronological order.
          </p>
        </div>

        {/* Calendar Jump */}
        <div className="mb-8">
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Jump to Date</h2>
            <TimelineJump />
          </div>
        </div>

        {/* Timeline Feed */}
        <TimelineFeed initialDays={initialDays} initialHasMore={initialHasMore} />
      </div>
    </div>
  )
}

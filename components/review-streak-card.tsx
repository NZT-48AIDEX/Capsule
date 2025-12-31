import { Flame } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

interface ReviewStreakCardProps {
  currentStreak: number
}

export function ReviewStreakCard({ currentStreak }: ReviewStreakCardProps) {
  if (currentStreak === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-orange-500/10 p-2">
            <Flame className="size-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-muted-foreground">Review Streak</p>
            <p className="text-2xl font-semibold">Start your first review</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/review">Review</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-orange-500/10 p-2">
          <Flame className="size-5 text-orange-600 dark:text-orange-400" />
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-muted-foreground">Review Streak</p>
          <p className="text-2xl font-semibold">
            🔥 {currentStreak}-day review streak
          </p>
        </div>
      </div>
    </div>
  )
}


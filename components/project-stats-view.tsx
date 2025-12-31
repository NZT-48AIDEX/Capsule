"use client"

import * as React from "react"
import { getProjectStats } from "@/app/actions/projects"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"

interface ProjectStatsViewProps {
  projectId: string
}

export function ProjectStatsView({ projectId }: ProjectStatsViewProps) {
  const [stats, setStats] = React.useState<{
    totalEntries: number
    totalTasks: number
    openTasks: number
    completedTasks: number
    topTags: Array<{ id: string; name: string; color: string | null; count: number }>
    topPeople: Array<{ id: string; name: string; count: number }>
    activity: Array<{ dayKey: string; count: number }>
  } | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)

  React.useEffect(() => {
    loadStats()
  }, [projectId])

  const loadStats = async () => {
    setIsLoading(true)
    const result = await getProjectStats(projectId)
    if (result.success && result.stats) {
      setStats(result.stats)
    }
    setIsLoading(false)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  if (!stats) {
    return (
      <div className="rounded-2xl border border-border bg-card p-12 text-center">
        <p className="text-muted-foreground">Failed to load statistics.</p>
      </div>
    )
  }

  const maxActivity = Math.max(...stats.activity.map((a) => a.count), 1)

  return (
    <div className="space-y-6">
      {/* Overview Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalEntries}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalTasks}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Open Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.openTasks}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Completed Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completedTasks}</div>
          </CardContent>
        </Card>
      </div>

      {/* Activity Sparkline */}
      <Card>
        <CardHeader>
          <CardTitle>Activity (Last 14 Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end gap-1 h-32 pb-8">
            {stats.activity.map((day) => {
              const height = maxActivity > 0 ? (day.count / maxActivity) * 100 : 0
              const date = new Date(day.dayKey)
              return (
                <div
                  key={day.dayKey}
                  className="flex-1 flex flex-col items-center gap-1 group"
                  title={`${day.dayKey}: ${day.count} ${day.count === 1 ? "entry" : "entries"}`}
                >
                  <div
                    className="w-full bg-primary rounded-t transition-all hover:bg-primary/80 min-h-[4px]"
                    style={{ height: `${Math.max(height, 4)}%` }}
                  />
                  <span className="text-xs text-muted-foreground">
                    {date.getDate()}
                  </span>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Top Tags and People */}
      <div className="grid gap-6 md:grid-cols-2">
        {stats.topTags.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Top Tags</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {stats.topTags.map((tag) => (
                  <div key={tag.id} className="flex items-center justify-between">
                    <Badge variant="secondary" style={{ borderColor: tag.color || undefined }}>
                      {tag.name}
                    </Badge>
                    <span className="text-sm text-muted-foreground">{tag.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {stats.topPeople.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Top People</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {stats.topPeople.map((person) => (
                  <div key={person.id} className="flex items-center justify-between">
                    <span className="text-sm">{person.name}</span>
                    <span className="text-sm text-muted-foreground">{person.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}


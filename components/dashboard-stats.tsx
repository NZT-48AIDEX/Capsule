import { FileText, CheckSquare, Tag } from "lucide-react"

interface Stats {
  entriesToday: number
  tasksToday: number
  uniqueTagsToday: number
}

export function DashboardStats({ stats }: { stats: Stats }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-500/10 p-2">
            <FileText className="size-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Entries Today</p>
            <p className="text-2xl font-semibold">{stats.entriesToday}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-red-500/10 p-2">
            <CheckSquare className="size-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Tasks Today</p>
            <p className="text-2xl font-semibold">{stats.tasksToday}</p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-purple-500/10 p-2">
            <Tag className="size-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-muted-foreground">Unique Tags</p>
            <p className="text-2xl font-semibold">{stats.uniqueTagsToday}</p>
          </div>
        </div>
      </div>
    </div>
  )
}


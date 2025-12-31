import { AISettings } from "@/components/ai-settings"
import { DataManagement } from "@/components/data-management"
import { BackfillProjects } from "@/components/backfill-projects"

export default function Settings() {
  return (
    <div className="p-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
          <p className="mt-2 text-muted-foreground">
            Manage your application settings and preferences.
          </p>
        </div>
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-6">
            <AISettings />
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <DataManagement />
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <BackfillProjects />
          </div>
        </div>
      </div>
    </div>
  )
}


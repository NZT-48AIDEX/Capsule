import { Suspense } from "react"
import { RecentCaptures } from "@/components/recent-captures"
import { CaptureForm } from "@/components/capture-form"
import { Skeleton } from "@/components/ui/skeleton"

function CaptureFormSuspense() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      }
    >
      <CaptureForm />
    </Suspense>
  )
}

export default function Capture() {
  return (
    <div className="flex h-full">
      <div className="flex-1 overflow-y-auto p-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight">Capture</h1>
            <p className="mt-2 text-muted-foreground">
              Capture your thoughts, ideas, and notes.
            </p>
          </div>

          <CaptureFormSuspense />
        </div>
      </div>

      {/* Recent Captures Sidebar */}
      <div className="w-80 border-l border-border bg-background/50">
        <RecentCaptures />
      </div>
    </div>
  )
}

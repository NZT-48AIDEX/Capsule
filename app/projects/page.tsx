import { listProjects } from "@/app/actions/projects"
import { Button } from "@/components/ui/button"
import { NewProjectModal } from "@/components/new-project-modal"
import { ProjectCard } from "@/components/project-card"
import { Plus } from "lucide-react"
import { Suspense } from "react"
import { Skeleton } from "@/components/ui/skeleton"

function ProjectsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-48 w-full rounded-xl" />
        ))}
      </div>
    </div>
  )
}

async function ProjectsContent() {
  const result = await listProjects()
  const projects = result.success ? result.projects : []

  return (
    <>
      {/* Header */}
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
          <p className="mt-2 text-muted-foreground">
            Organize your entries by project or area of focus.
          </p>
        </div>
        <NewProjectButton />
      </div>

      {/* Projects Grid */}
      {projects.length === 0 ? (
        <EmptyState />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}
    </>
  )
}

function NewProjectButton() {
  return (
    <NewProjectModal
      trigger={
        <Button className="gap-2">
          <Plus className="size-4" />
          New Project
        </Button>
      }
    />
  )
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-border bg-card p-12 text-center">
      <div className="mx-auto max-w-md">
        <div className="mb-4 flex justify-center">
          <div className="rounded-full bg-muted p-6">
            <Plus className="size-8 text-muted-foreground" />
          </div>
        </div>
        <h2 className="mb-2 text-xl font-semibold">No projects yet</h2>
        <p className="mb-6 text-muted-foreground">
          Create your first project to start organizing your entries by project or area of focus.
        </p>
        <NewProjectButton />
      </div>
    </div>
  )
}

export default function ProjectsPage() {
  return (
    <div className="p-8">
      <div className="mx-auto max-w-7xl">
        <Suspense fallback={<ProjectsSkeleton />}>
          <ProjectsContent />
        </Suspense>
      </div>
    </div>
  )
}


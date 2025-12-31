import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { ProjectHeader } from "@/components/project-header"
import { ProjectTimelineView } from "@/components/project-timeline-view"
import { ProjectOpenLoopsView } from "@/components/project-open-loops-view"
import { ProjectStatsView } from "@/components/project-stats-view"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { id } = await params

  const project = await prisma.project.findUnique({
    where: { id },
  })

  if (!project) {
    notFound()
  }

  return (
    <div className="p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header with Actions */}
        <ProjectHeader project={project} />

        {/* Tabs */}
        <Tabs defaultValue="timeline" className="mt-8">
          <TabsList>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="open-loops">Open Loops</TabsTrigger>
            <TabsTrigger value="stats">Stats</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="mt-6">
            <ProjectTimelineView projectId={id} />
          </TabsContent>

          <TabsContent value="open-loops" className="mt-6">
            <ProjectOpenLoopsView projectId={id} />
          </TabsContent>

          <TabsContent value="stats" className="mt-6">
            <ProjectStatsView projectId={id} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

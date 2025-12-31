"use client"

import * as React from "react"
import Link from "next/link"
import { formatDistanceToNow } from "date-fns"
import { Card, CardContent } from "@/components/ui/card"
import { ProjectWithStats } from "@/app/actions/projects"
import { cn } from "@/lib/utils"

interface ProjectCardProps {
  project: ProjectWithStats
}

export function ProjectCard({ project }: ProjectCardProps) {
  const color = project.color || "#3b82f6"

  return (
    <Link href={`/projects/${project.id}`}>
      <Card className="transition-colors hover:bg-accent/50 hover:border-primary/50 cursor-pointer h-full">
        <CardContent className="p-6">
          <div className="space-y-4">
            {/* Header */}
            <div className="flex items-start gap-3">
              <div
                className="h-4 w-4 rounded-full shrink-0 mt-1"
                style={{ backgroundColor: color }}
              />
              <div className="flex-1 min-w-0">
                <h3 className="text-lg font-semibold truncate">{project.name}</h3>
                {project.description && (
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                    {project.description}
                  </p>
                )}
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 pt-2 border-t">
              <div>
                <div className="text-2xl font-bold">{project.totalEntries}</div>
                <div className="text-xs text-muted-foreground">Total entries</div>
              </div>
              <div>
                <div className="text-2xl font-bold">{project.openTasks}</div>
                <div className="text-xs text-muted-foreground">Open tasks</div>
              </div>
            </div>

            {/* Last touched */}
            {project.lastTouchedAt && (
              <div className="text-xs text-muted-foreground pt-2 border-t">
                Last touched {formatDistanceToNow(project.lastTouchedAt, { addSuffix: true })}
              </div>
            )}
            {!project.lastTouchedAt && project.totalEntries === 0 && (
              <div className="text-xs text-muted-foreground pt-2 border-t">No entries yet</div>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}


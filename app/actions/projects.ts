"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const createProjectSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().optional(),
  description: z.string().optional(),
})

const updateProjectSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(100).optional(),
  color: z.string().optional(),
  description: z.string().optional(),
})

const deleteProjectSchema = z.object({
  id: z.string(),
})

const setEntryProjectSchema = z.object({
  entryId: z.string(),
  projectId: z.string().nullable(),
})

export interface ProjectWithStats {
  id: string
  name: string
  color: string | null
  description: string | null
  createdAt: Date
  updatedAt: Date
  totalEntries: number
  openTasks: number
  lastTouchedAt: Date | null
}

/**
 * List all projects with statistics
 * @returns Projects with total entries, open tasks, and lastTouchedAt
 */
export async function listProjects() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { name: "asc" },
    })

    // Get stats for each project
    const projectsWithStats: ProjectWithStats[] = await Promise.all(
      projects.map(async (project) => {
        // Get total entries count
        const totalEntries = await prisma.entry.count({
          where: { projectId: project.id },
        })

        // Get open tasks count
        const openTasks = await prisma.entry.count({
          where: {
            projectId: project.id,
            type: EntryType.TASK,
            isDone: false,
          },
        })

        // Get last touched date (max createdAt)
        const lastEntry = await prisma.entry.findFirst({
          where: { projectId: project.id },
          orderBy: { createdAt: "desc" },
          select: { createdAt: true },
        })

        return {
          ...project,
          totalEntries,
          openTasks,
          lastTouchedAt: lastEntry?.createdAt || null,
        }
      })
    )

    return {
      success: true,
      projects: projectsWithStats,
    }
  } catch (error) {
    console.error("Error listing projects:", error)
    return {
      success: false,
      projects: [],
      error: "Failed to list projects",
    }
  }
}

/**
 * Create a new project
 * @param data - Project data (name, optional color and description)
 * @returns Created project
 */
export async function createProject(data: z.infer<typeof createProjectSchema>) {
  try {
    const validated = createProjectSchema.parse(data)

    // Check if project with same name already exists
    const existing = await prisma.project.findUnique({
      where: { name: validated.name },
    })

    if (existing) {
      return {
        success: false,
        error: "A project with this name already exists",
      }
    }

    const project = await prisma.project.create({
      data: {
        name: validated.name,
        color: validated.color || null,
        description: validated.description || null,
      },
    })

    revalidatePath("/")
    revalidatePath("/projects")
    return {
      success: true,
      project,
    }
  } catch (error) {
    console.error("Error creating project:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to create project",
    }
  }
}

/**
 * Update a project
 * @param data - Project data (id, optional name, color, description)
 * @returns Updated project
 */
export async function updateProject(data: z.infer<typeof updateProjectSchema>) {
  try {
    const validated = updateProjectSchema.parse(data)

    // Check if project exists
    const existing = await prisma.project.findUnique({
      where: { id: validated.id },
    })

    if (!existing) {
      return {
        success: false,
        error: "Project not found",
      }
    }

    // If name is being updated, check for duplicates
    if (validated.name && validated.name !== existing.name) {
      const nameExists = await prisma.project.findUnique({
        where: { name: validated.name },
      })

      if (nameExists) {
        return {
          success: false,
          error: "A project with this name already exists",
        }
      }
    }

    // Build update data (only include fields that are provided)
    const updateData: {
      name?: string
      color?: string | null
      description?: string | null
    } = {}

    if (validated.name !== undefined) {
      updateData.name = validated.name
    }
    if (validated.color !== undefined) {
      updateData.color = validated.color || null
    }
    if (validated.description !== undefined) {
      updateData.description = validated.description || null
    }

    const project = await prisma.project.update({
      where: { id: validated.id },
      data: updateData,
    })

    revalidatePath("/")
    revalidatePath("/projects")
    return {
      success: true,
      project,
    }
  } catch (error) {
    console.error("Error updating project:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to update project",
    }
  }
}

/**
 * Delete a project
 * If project has entries, sets their projectId to null before deleting
 * @param data - Project id
 * @returns Success status
 */
export async function deleteProject(data: z.infer<typeof deleteProjectSchema>) {
  try {
    const validated = deleteProjectSchema.parse(data)

    // Check if project exists
    const existing = await prisma.project.findUnique({
      where: { id: validated.id },
    })

    if (!existing) {
      return {
        success: false,
        error: "Project not found",
      }
    }

    // Set all entries' projectId to null if they reference this project
    await prisma.entry.updateMany({
      where: { projectId: validated.id },
      data: { projectId: null },
    })

    // Delete the project
    await prisma.project.delete({
      where: { id: validated.id },
    })

    revalidatePath("/")
    revalidatePath("/projects")
    return {
      success: true,
    }
  } catch (error) {
    console.error("Error deleting project:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to delete project",
    }
  }
}

/**
 * Attach or detach an entry from a project
 * @param data - Entry id and project id (or null to detach)
 * @returns Updated entry
 */
export async function setEntryProject(data: z.infer<typeof setEntryProjectSchema>) {
  try {
    const validated = setEntryProjectSchema.parse(data)

    // Check if entry exists
    const entry = await prisma.entry.findUnique({
      where: { id: validated.entryId },
    })

    if (!entry) {
      return {
        success: false,
        error: "Entry not found",
      }
    }

    // If projectId is provided, verify project exists
    if (validated.projectId !== null) {
      const project = await prisma.project.findUnique({
        where: { id: validated.projectId },
      })

      if (!project) {
        return {
          success: false,
          error: "Project not found",
        }
      }
    }

    // Update entry's projectId
    const updatedEntry = await prisma.entry.update({
      where: { id: validated.entryId },
      data: {
        projectId: validated.projectId,
      },
      include: {
        project: true,
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    revalidatePath("/")
    revalidatePath("/timeline")
    revalidatePath("/projects")
    return {
      success: true,
      entry: updatedEntry,
    }
  } catch (error) {
    console.error("Error setting entry project:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to set entry project",
    }
  }
}

/**
 * Get project entries grouped by dayKey
 * @param projectId - Project ID
 * @returns Entries grouped by dayKey
 */
export async function getProjectEntries(projectId: string) {
  try {
    const entries = await prisma.entry.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    // Group by dayKey
    const grouped = new Map<string, typeof entries>()
    for (const entry of entries) {
      const dayKey = entry.dayKey
      if (!grouped.has(dayKey)) {
        grouped.set(dayKey, [])
      }
      grouped.get(dayKey)!.push(entry)
    }

    // Convert to array and sort by dayKey (descending)
    const days = Array.from(grouped.entries())
      .map(([dayKey, entries]) => ({ dayKey, entries }))
      .sort((a, b) => b.dayKey.localeCompare(a.dayKey))

    return {
      success: true,
      days,
    }
  } catch (error) {
    console.error("Error fetching project entries:", error)
    return {
      success: false,
      days: [],
      error: "Failed to fetch project entries",
    }
  }
}

/**
 * Get project open tasks
 * @param projectId - Project ID
 * @returns Open tasks for the project
 */
export async function getProjectOpenTasks(projectId: string) {
  try {
    const tasks = await prisma.entry.findMany({
      where: {
        projectId,
        type: EntryType.TASK,
        isDone: false,
      },
      orderBy: { createdAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    return {
      success: true,
      tasks,
    }
  } catch (error) {
    console.error("Error fetching project open tasks:", error)
    return {
      success: false,
      tasks: [],
      error: "Failed to fetch project open tasks",
    }
  }
}

/**
 * Get project statistics
 * @param projectId - Project ID
 * @returns Project statistics
 */
export async function getProjectStats(projectId: string) {
  try {
    // Get all entries for the project
    const entries = await prisma.entry.findMany({
      where: { projectId },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    const totalEntries = entries.length
    const tasks = entries.filter((e) => e.type === EntryType.TASK)
    const totalTasks = tasks.length
    const completedTasks = tasks.filter((e) => e.isDone && e.doneAt !== null).length
    const openTasks = totalTasks - completedTasks

    // Count tags
    const tagCounts = new Map<string, { id: string; name: string; color: string | null; count: number }>()
    entries.forEach((entry) => {
      entry.tags.forEach(({ tag }) => {
        const existing = tagCounts.get(tag.id)
        if (existing) {
          existing.count++
        } else {
          tagCounts.set(tag.id, {
            id: tag.id,
            name: tag.name,
            color: tag.color,
            count: 1,
          })
        }
      })
    })

    const topTags = Array.from(tagCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    // Count people
    const personCounts = new Map<string, { id: string; name: string; count: number }>()
    entries.forEach((entry) => {
      entry.persons.forEach(({ person }) => {
        const existing = personCounts.get(person.id)
        if (existing) {
          existing.count++
        } else {
          personCounts.set(person.id, {
            id: person.id,
            name: person.name,
            count: 1,
          })
        }
      })
    })

    const topPeople = Array.from(personCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    // Activity sparkline (last 14 days)
    const today = new Date()
    const dayKeys: string[] = []
    for (let i = 0; i < 14; i++) {
      const date = new Date(today)
      date.setDate(date.getDate() - i)
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, "0")
      const day = String(date.getDate()).padStart(2, "0")
      dayKeys.push(`${year}-${month}-${day}`)
    }

    const activityCounts = new Map<string, number>()
    dayKeys.forEach((dayKey) => {
      activityCounts.set(dayKey, 0)
    })

    entries.forEach((entry) => {
      if (dayKeys.includes(entry.dayKey)) {
        const current = activityCounts.get(entry.dayKey) || 0
        activityCounts.set(entry.dayKey, current + 1)
      }
    })

    const activity = dayKeys
      .reverse()
      .map((dayKey) => ({
        dayKey,
        count: activityCounts.get(dayKey) || 0,
      }))

    return {
      success: true,
      stats: {
        totalEntries,
        totalTasks,
        openTasks,
        completedTasks,
        topTags,
        topPeople,
        activity,
      },
    }
  } catch (error) {
    console.error("Error fetching project stats:", error)
    return {
      success: false,
      stats: null,
      error: "Failed to fetch project stats",
    }
  }
}

const backfillProjectsByTagsSchema = z.array(
  z.object({
    projectId: z.string(),
    tagIds: z.array(z.string()),
  })
)

/**
 * Backfill projects for entries based on tag mappings
 * Only assigns projects to entries that:
 * - Have any of the mapped tags
 * - Currently have projectId = null
 * @param mappings - Array of project-to-tag mappings
 * @returns Report of entries updated per project
 */
export async function backfillProjectsByTags(
  mappings: z.infer<typeof backfillProjectsByTagsSchema>
) {
  try {
    // Use safeParse to handle validation errors gracefully
    const validationResult = backfillProjectsByTagsSchema.safeParse(mappings)
    
    if (!validationResult.success) {
      // Convert Zod issues to user-friendly string
      const errorMessages = validationResult.error.issues.map(
        (issue) => `${issue.path.join(".")}: ${issue.message}`
      )
      return {
        success: false,
        report: [],
        error: `Validation failed: ${errorMessages.join(", ")}`,
      }
    }
    
    const validated = validationResult.data

    if (validated.length === 0) {
      return {
        success: false,
        report: [],
        error: "No mappings provided",
      }
    }

    // Build a map of tagId -> projectId
    // If a tag maps to multiple projects, use the first one
    const tagToProjectMap = new Map<string, string>()
    for (const mapping of validated) {
      // Verify project exists
      const project = await prisma.project.findUnique({
        where: { id: mapping.projectId },
      })
      if (!project) {
        return {
          success: false,
          report: [],
          error: `Project ${mapping.projectId} not found`,
        }
      }

      // Verify tags exist
      for (const tagId of mapping.tagIds) {
        const tag = await prisma.tag.findUnique({
          where: { id: tagId },
        })
        if (!tag) {
          return {
            success: false,
            report: [],
            error: `Tag ${tagId} not found`,
          }
        }

        // Only set if not already mapped (first project wins)
        if (!tagToProjectMap.has(tagId)) {
          tagToProjectMap.set(tagId, mapping.projectId)
        }
      }
    }

    // Get all tag IDs that are mapped
    const mappedTagIds = Array.from(tagToProjectMap.keys())

    if (mappedTagIds.length === 0) {
      return {
        success: true,
        report: [],
      }
    }

    // Find entries that:
    // 1. Have projectId = null
    // 2. Have at least one of the mapped tags
    const entriesToUpdate = await prisma.entry.findMany({
      where: {
        projectId: null,
        tags: {
          some: {
            tagId: {
              in: mappedTagIds,
            },
          },
        },
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
      },
    })

    // Group entries by project (based on their tags)
    const projectUpdates = new Map<string, string[]>() // projectId -> entryIds[]

    for (const entry of entriesToUpdate) {
      // Find the first mapped tag in this entry
      let assignedProjectId: string | null = null
      for (const { tag } of entry.tags) {
        if (tagToProjectMap.has(tag.id)) {
          assignedProjectId = tagToProjectMap.get(tag.id)!
          break // Use first matching tag
        }
      }

      if (assignedProjectId) {
        const existing = projectUpdates.get(assignedProjectId)
        if (existing) {
          existing.push(entry.id)
        } else {
          projectUpdates.set(assignedProjectId, [entry.id])
        }
      }
    }

    // Update entries in batches per project
    const report: Array<{ projectId: string; projectName: string; entriesUpdated: number }> = []

    for (const [projectId, entryIds] of projectUpdates.entries()) {
      // Get project name for report
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { name: true },
      })

      // Update all entries for this project
      const updateResult = await prisma.entry.updateMany({
        where: {
          id: {
            in: entryIds,
          },
          projectId: null, // Double-check: only update if still null
        },
        data: {
          projectId,
        },
      })

      report.push({
        projectId,
        projectName: project?.name || projectId,
        entriesUpdated: updateResult.count,
      })
    }

    // Revalidate paths
    revalidatePath("/")
    revalidatePath("/projects")
    revalidatePath("/timeline")
    revalidatePath("/search")

    return {
      success: true,
      report,
    }
  } catch (error) {
    console.error("Error backfilling projects:", error)
    // All errors are now strings - Zod errors handled above
    return {
      success: false,
      report: [],
      error: "Failed to backfill projects",
    }
  }
}


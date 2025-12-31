"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"

export async function getTodayStats() {
  try {
    const today = new Date()
    const dayKey = today.toISOString().split("T")[0]

    const [totalEntries, tasks, entriesWithTags] = await Promise.all([
      prisma.entry.count({
        where: { dayKey },
      }),
      prisma.entry.count({
        where: {
          dayKey,
          type: EntryType.TASK,
        },
      }),
      prisma.entry.findMany({
        where: { dayKey },
        include: {
          tags: {
            include: { tag: true },
          },
        },
      }),
    ])

    // Get unique tags
    const uniqueTags = new Set<string>()
    entriesWithTags.forEach((entry) => {
      entry.tags.forEach(({ tag }) => {
        uniqueTags.add(tag.id)
      })
    })

    return {
      success: true,
      stats: {
        entriesToday: totalEntries,
        tasksToday: tasks,
        uniqueTagsToday: uniqueTags.size,
      },
    }
  } catch (error) {
    console.error("Error fetching today stats:", error)
    return {
      success: false,
      stats: {
        entriesToday: 0,
        tasksToday: 0,
        uniqueTagsToday: 0,
      },
    }
  }
}

export async function getTodayEntries(filters?: {
  type?: EntryType
  tagId?: string
  personId?: string
}) {
  try {
    const today = new Date()
    const dayKey = today.toISOString().split("T")[0]

    const where: any = { dayKey }

    if (filters?.type) {
      where.type = filters.type
    }

    if (filters?.tagId) {
      where.tags = {
        some: {
          tagId: filters.tagId,
        },
      }
    }

    if (filters?.personId) {
      where.persons = {
        some: {
          personId: filters.personId,
        },
      }
    }

    const entries = await prisma.entry.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
        project: true,
      },
    })

    return { success: true, entries }
  } catch (error) {
    console.error("Error fetching today entries:", error)
    return { success: false, entries: [] }
  }
}

export async function getTodayTasks() {
  try {
    const today = new Date()
    const dayKey = today.toISOString().split("T")[0]

    const tasks = await prisma.entry.findMany({
      where: {
        dayKey,
        type: EntryType.TASK,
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

    return { success: true, tasks }
  } catch (error) {
    console.error("Error fetching today tasks:", error)
    return { success: false, tasks: [] }
  }
}

export async function getTodayFilters() {
  try {
    const today = new Date()
    const dayKey = today.toISOString().split("T")[0]

    const [tags, people] = await Promise.all([
      prisma.tag.findMany({
        where: {
          entries: {
            some: {
              entry: {
                dayKey,
              },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.person.findMany({
        where: {
          entries: {
            some: {
              entry: {
                dayKey,
              },
            },
          },
        },
        orderBy: { name: "asc" },
      }),
    ])

    return { success: true, tags, people }
  } catch (error) {
    console.error("Error fetching today filters:", error)
    return { success: false, tags: [], people: [] }
  }
}


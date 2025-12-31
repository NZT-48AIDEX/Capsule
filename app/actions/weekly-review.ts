"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getWeekRange, getTodayDayKey, getCurrentWeekKey, getCurrentWeekRange } from "@/lib/utils"
import { generateWeeklySummary, type DailyReflectionContent } from "@/lib/weekly-summary-generator"

/**
 * Get daily REFLECTION entries for a given week (Monday-Sunday)
 * @param weekKey - ISO week key (e.g., "2025-W52")
 * @returns Array of REFLECTION entries with createdAt, content, and reviewedDayKey from rawMeta
 */
export async function getDailyReflectionsForWeek(weekKey: string) {
  try {
    // Convert weekKey to week range (Mon-Sun)
    // Parse weekKey format: YYYY-W##
    const match = weekKey.match(/^(\d{4})-W(\d{1,2})$/)
    if (!match) {
      return {
        success: false,
        reflections: [],
        error: "Invalid weekKey format. Expected YYYY-W##",
      }
    }

    const yearNum = parseInt(match[1], 10)
    const weekNumInt = parseInt(match[2], 10)

    if (weekNumInt < 1 || weekNumInt > 53) {
      return {
        success: false,
        reflections: [],
        error: "Invalid week number. Must be between 1 and 53",
      }
    }

    // Calculate a date within the target week using ISO week calculation
    // Jan 4 is always in week 1 of its year (ISO standard)
    const jan4 = new Date(yearNum, 0, 4)
    const jan4Day = jan4.getDay() || 7 // Convert Sunday (0) to 7
    const jan4Monday = new Date(jan4)
    jan4Monday.setDate(4 - jan4Day + 1) // Monday of week containing Jan 4

    // Calculate target Thursday: jan4Monday + (weekNum - 1) * 7 + 3
    // Using Thursday ensures we're in the correct ISO week year
    const targetThursday = new Date(jan4Monday)
    targetThursday.setDate(jan4Monday.getDate() + (weekNumInt - 1) * 7 + 3)

    // Get week range from the target date
    const weekRange = getWeekRange(targetThursday)
    
    // Query REFLECTION entries within the week range
    const reflections = await prisma.entry.findMany({
      where: {
        type: EntryType.REFLECTION,
        dayKey: {
          gte: weekRange.startDayKey,
          lte: weekRange.endDayKey,
        },
      },
      select: {
        id: true,
        createdAt: true,
        content: true,
        rawMeta: true,
        dayKey: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    // Parse rawMeta to extract reviewedDayKey
    const reflectionsWithMeta = reflections.map((reflection) => {
      let reviewedDayKey: string | null = null
      if (reflection.rawMeta) {
        try {
          const meta = JSON.parse(reflection.rawMeta)
          reviewedDayKey = meta.reviewedDayKey || null
        } catch {
          // Invalid JSON, skip
        }
      }
      return {
        id: reflection.id,
        createdAt: reflection.createdAt,
        content: reflection.content,
        dayKey: reflection.dayKey,
        reviewedDayKey,
      }
    })

    return {
      success: true,
      reflections: reflectionsWithMeta,
    }
  } catch (error) {
    console.error("Error fetching daily reflections for week:", error)
    return {
      success: false,
      reflections: [],
      error: "Failed to fetch daily reflections",
    }
  }
}

/**
 * Get statistics for a week
 * @param weekRangeDayKeys - Array of dayKeys for the week (Mon-Sun)
 * @returns Statistics including total entries, tasks, completed tasks, top tags, top people
 */
export async function getWeekStats(weekRangeDayKeys: string[]) {
  try {
    if (!weekRangeDayKeys || weekRangeDayKeys.length === 0) {
      return {
        success: false,
        stats: null,
        error: "weekRangeDayKeys must be a non-empty array",
      }
    }

    // Get all entries for the week
    const entries = await prisma.entry.findMany({
      where: {
        dayKey: {
          in: weekRangeDayKeys,
        },
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        persons: {
          include: {
            person: true,
          },
        },
        project: true,
      },
    })

    // Calculate totals
    const totalEntries = entries.length
    const tasks = entries.filter((e) => e.type === EntryType.TASK)
    const totalTasks = tasks.length
    const completedTasks = tasks.filter((e) => e.isDone && e.doneAt !== null).length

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

    // Get top 5 tags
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

    // Get top 5 people
    const topPeople = Array.from(personCounts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)

    // Count projects (ignore null projectId)
    const projectCounts = new Map<string, { id: string; name: string; color: string | null; entryCount: number; openTasksCount: number }>()
    entries.forEach((entry) => {
      if (entry.projectId && entry.project) {
        const existing = projectCounts.get(entry.projectId)
        if (existing) {
          existing.entryCount++
          // Count open tasks for this project in this week
          if (entry.type === EntryType.TASK && !entry.isDone) {
            existing.openTasksCount++
          }
        } else {
          projectCounts.set(entry.projectId, {
            id: entry.project.id,
            name: entry.project.name,
            color: entry.project.color,
            entryCount: 1,
            openTasksCount: entry.type === EntryType.TASK && !entry.isDone ? 1 : 0,
          })
        }
      }
    })

    // Get top 3 projects by entry count
    const topProjects = Array.from(projectCounts.values())
      .sort((a, b) => b.entryCount - a.entryCount)
      .slice(0, 3)

    return {
      success: true,
      stats: {
        totalEntries,
        totalTasks,
        completedTasks,
        topTags,
        topPeople,
        topProjects,
      },
    }
  } catch (error) {
    console.error("Error fetching week stats:", error)
    return {
      success: false,
      stats: null,
      error: "Failed to fetch week stats",
    }
  }
}

/**
 * Get existing weekly reflection for a given weekKey
 * @param weekKey - ISO week key (e.g., "2025-W52")
 * @returns Weekly reflection Entry if exists, null otherwise
 */
export async function getExistingWeeklyReflection(weekKey: string) {
  try {
    const weeklyReflection = await prisma.entry.findFirst({
      where: {
        type: EntryType.WEEKLY_REFLECTION,
        weekKey,
      },
      include: {
        tags: {
          include: {
            tag: true,
          },
        },
        persons: {
          include: {
            person: true,
          },
        },
        weeklyLinks: {
          include: {
            dailyReflection: {
              select: {
                id: true,
                createdAt: true,
                content: true,
                dayKey: true,
                rawMeta: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    })

    return {
      success: true,
      weeklyReflection,
    }
  } catch (error) {
    console.error("Error fetching existing weekly reflection:", error)
    return {
      success: false,
      weeklyReflection: null,
      error: "Failed to fetch weekly reflection",
    }
  }
}

/**
 * Check if there are any daily reflections in the current week
 */
export async function hasDailyReflectionsInCurrentWeek(): Promise<boolean> {
  try {
    const currentWeekKey = getCurrentWeekKey()
    const weekRange = getCurrentWeekRange()

    const count = await prisma.entry.count({
      where: {
        type: EntryType.REFLECTION,
        dayKey: {
          gte: weekRange.startDayKey,
          lte: weekRange.endDayKey,
        },
      },
    })

    return count > 0
  } catch (error) {
    console.error("Error checking daily reflections in current week:", error)
    return false
  }
}

/**
 * Get daily reflections linked to a weekly reflection
 */
export async function getLinkedDailyReflections(weeklyId: string) {
  try {
    const links = await prisma.weeklyLink.findMany({
      where: { weeklyId },
      include: {
        dailyReflection: {
          include: {
            tags: {
              include: { tag: true },
            },
            persons: {
              include: { person: true },
            },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    })

    const reflections = links.map((link) => link.dailyReflection)

    return {
      success: true,
      reflections,
    }
  } catch (error) {
    console.error("Error fetching linked daily reflections:", error)
    return {
      success: false,
      reflections: [],
      error: "Failed to fetch linked daily reflections",
    }
  }
}

/**
 * Zod schema for finalizing weekly review
 */
const finalizeWeeklyReviewSchema = z.object({
  weekKey: z.string().regex(/^\d{4}-W\d{1,2}$/, "weekKey must be in YYYY-W## format"),
  linkedDailyReflectionIds: z.array(z.string()).optional().default([]),
  isPreview: z.boolean().optional(),
  daysIncluded: z.number().int().min(1).max(7).optional(),
})

/**
 * Finalize weekly review by generating summary and creating/updating weekly reflection
 * @param data - weekKey and optional linkedDailyReflectionIds
 * @returns Weekly reflection ID
 */
export async function finalizeWeeklyReview(
  data: z.infer<typeof finalizeWeeklyReviewSchema>
) {
  try {
    const validated = finalizeWeeklyReviewSchema.parse(data)

    // Get week range from weekKey
    const match = validated.weekKey.match(/^(\d{4})-W(\d{1,2})$/)
    if (!match) {
      return {
        success: false,
        error: "Invalid weekKey format",
      }
    }

    const yearNum = parseInt(match[1], 10)
    const weekNumInt = parseInt(match[2], 10)

    if (weekNumInt < 1 || weekNumInt > 53) {
      return {
        success: false,
        error: "Invalid week number",
      }
    }

    // Calculate week range
    const jan4 = new Date(yearNum, 0, 4)
    const jan4Day = jan4.getDay() || 7
    const jan4Monday = new Date(jan4)
    jan4Monday.setDate(4 - jan4Day + 1)
    const targetThursday = new Date(jan4Monday)
    targetThursday.setDate(jan4Monday.getDate() + (weekNumInt - 1) * 7 + 3)
    const weekRange = getWeekRange(targetThursday)

    // Fetch daily reflections
    let dailyReflections: Array<{ id: string; content: string | null; rawMeta: string | null }>
    let reflectionContents: DailyReflectionContent[]
    
    if (validated.linkedDailyReflectionIds && validated.linkedDailyReflectionIds.length > 0) {
      // Fetch only specified reflections
      dailyReflections = await prisma.entry.findMany({
        where: {
          id: {
            in: validated.linkedDailyReflectionIds,
          },
          type: EntryType.REFLECTION,
        },
        select: {
          id: true,
          content: true,
          rawMeta: true,
        },
      })

      // Prepare reflection content for summary generation
      reflectionContents = dailyReflections.map((r) => {
        let reviewedDayKey: string | null = null
        if (r.rawMeta) {
          try {
            const meta = JSON.parse(r.rawMeta)
            reviewedDayKey = meta.reviewedDayKey || null
          } catch {
            // Invalid JSON, skip
          }
        }
        return {
          content: r.content,
          reviewedDayKey,
        }
      })
    } else {
      // Fetch all reflections for the week
      const reflectionsResult = await getDailyReflectionsForWeek(validated.weekKey)
      if (!reflectionsResult.success) {
        return {
          success: false,
          error: reflectionsResult.error || "Failed to fetch daily reflections",
        }
      }
      // Use the reflections directly (they already have reviewedDayKey parsed)
      reflectionContents = reflectionsResult.reflections.map((r) => ({
        content: r.content,
        reviewedDayKey: r.reviewedDayKey,
      }))

      // Get reflection IDs for linking
      dailyReflections = reflectionsResult.reflections.map((r) => ({
        id: r.id,
        content: r.content,
        rawMeta: null,
      }))
    }

    // Generate weekly summary
    const weeklySummary = await generateWeeklySummary(
      reflectionContents,
      validated.weekKey,
      weekRange
    )

    // Build markdown content
    const content = `## What Stood Out

${weeklySummary.summary.map((item) => `- ${item}`).join("\n")}

## Wins

${weeklySummary.wins.map((item) => `- ${item}`).join("\n")}

## Recurring Unresolved

${weeklySummary.recurringUnresolved.length > 0
  ? weeklySummary.recurringUnresolved.map((item) => `- ${item}`).join("\n")
  : "None identified this week."}

## Themes

${weeklySummary.themes.map((item) => `- ${item}`).join("\n")}`

    // Check for existing weekly reflection (guardrail: only 1 per weekKey)
    const existing = await prisma.entry.findFirst({
      where: {
        type: EntryType.WEEKLY_REFLECTION,
        weekKey: validated.weekKey,
      },
    })

    const todayDayKey = getTodayDayKey()
    const linkedCount = validated.linkedDailyReflectionIds?.length || dailyReflections.length

    // Determine if this is a preview
    // If isPreview is explicitly false or week is complete, it's not a preview
    // Otherwise, if isPreview is true or daysIncluded is provided, it's a preview
    const isPreview = validated.isPreview === true || (validated.daysIncluded !== undefined && validated.daysIncluded < 7)

    // Prepare rawMeta
    const rawMeta = {
      weekKey: validated.weekKey,
      weekStartDayKey: weekRange.startDayKey,
      weekEndDayKey: weekRange.endDayKey,
      linkedCount,
      weeklySummary,
      isPreview,
      ...(validated.daysIncluded !== undefined && { daysIncluded: validated.daysIncluded }),
    }

    let weeklyReflection
    if (existing) {
      // Update existing weekly reflection
      // First, delete existing WeeklyLinks
      await prisma.weeklyLink.deleteMany({
        where: { weeklyId: existing.id },
      })

      // Update the entry
      weeklyReflection = await prisma.entry.update({
        where: { id: existing.id },
        data: {
          title: `Weekly Review — ${validated.weekKey}`,
          content,
          dayKey: todayDayKey, // Update dayKey to today for timeline display
          rawMeta: JSON.stringify(rawMeta),
        },
      })
    } else {
      // Create new weekly reflection
      weeklyReflection = await prisma.entry.create({
        data: {
          type: EntryType.WEEKLY_REFLECTION,
          title: `Weekly Review — ${validated.weekKey}`,
          content,
          dayKey: todayDayKey, // Set to today for timeline display
          weekKey: validated.weekKey,
          sourceApp: "Capsule",
          rawMeta: JSON.stringify(rawMeta),
        },
      })
    }

    // Create WeeklyLink entries for all linked daily reflections
    const dailyReflectionIds = validated.linkedDailyReflectionIds?.length > 0
      ? validated.linkedDailyReflectionIds
      : dailyReflections.map((r) => r.id)

    if (dailyReflectionIds.length > 0) {
      await prisma.weeklyLink.createMany({
        data: dailyReflectionIds.map((dailyReflectionId) => ({
          weeklyId: weeklyReflection.id,
          dailyReflectionId,
        })),
      })
    }

    // Revalidate paths
    try {
      revalidatePath("/")
      revalidatePath("/timeline")
    } catch {
      // Ignore if not in Next.js request context
    }

    return {
      success: true,
      weeklyReflectionId: weeklyReflection.id,
      updated: !!existing,
    }
  } catch (error) {
    console.error("Error finalizing weekly review:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to finalize weekly review",
    }
  }
}

/**
 * Normalize text for comparison (lowercase, trim, remove trailing punctuation)
 */
function normalizeTextForDedup(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
}

/**
 * Extract unresolved items from reflection content
 */
function extractUnresolvedItemsFromContent(content: string | null): string[] {
  if (!content) return []

  // Find "What's Unresolved" section
  const unresolvedMatch = content.match(
    /##\s*What'?s?\s+Unresolved\s*\n\n([\s\S]+?)(?=\n##|$)/
  )

  if (!unresolvedMatch || !unresolvedMatch[1]) return []

  const unresolvedText = unresolvedMatch[1].trim()
  if (!unresolvedText) return []

  const items: string[] = []
  const lines = unresolvedText.split(/\n+/)

  for (const line of lines) {
    // Remove markdown bullets, numbered lists, hyphens
    const cleaned = line
      .replace(/^[-*•]\s+/, "")
      .replace(/^\d+[.)]\s+/, "")
      .replace(/^-\s+/, "")
      .trim()

    // Remove trailing punctuation
    const normalized = cleaned.replace(/[.!?]+$/, "").trim()

    if (normalized.length > 3 && normalized.length < 200) {
      items.push(normalized)
    }
  }

  return items
}

/**
 * Get aggregated unresolved items for a week
 * @param weekKey - ISO week key (e.g., "2025-W52")
 * @returns Ranked list of unresolved items with counts (top 10)
 */
export async function getWeeklyUnresolvedItems(weekKey: string) {
  try {
    // Get all daily reflections for the week
    const reflectionsResult = await getDailyReflectionsForWeek(weekKey)
    if (!reflectionsResult.success) {
      return {
        success: false,
        items: [],
        error: reflectionsResult.error || "Failed to fetch reflections",
      }
    }

    const reflections = reflectionsResult.reflections

    // Extract unresolved items from all reflections
    const allItems: string[] = []
    for (const reflection of reflections) {
      const items = extractUnresolvedItemsFromContent(reflection.content)
      allItems.push(...items)
    }

    if (allItems.length === 0) {
      return {
        success: true,
        items: [],
      }
    }

    // Normalize and count frequency
    const normalized = allItems.map((item) => normalizeTextForDedup(item))
    const counts = new Map<string, { text: string; count: number }>()

    for (let i = 0; i < allItems.length; i++) {
      const norm = normalized[i]
      const existing = counts.get(norm)
      if (existing) {
        existing.count++
        // Keep the longest/original casing version
        if (allItems[i].length > existing.text.length) {
          existing.text = allItems[i]
        }
      } else {
        counts.set(norm, { text: allItems[i], count: 1 })
      }
    }

    // Sort by frequency (descending), then alphabetically
    const ranked = Array.from(counts.values())
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count
        return a.text.localeCompare(b.text)
      })
      .slice(0, 10) // Top 10

    return {
      success: true,
      items: ranked,
    }
  } catch (error) {
    console.error("Error getting weekly unresolved items:", error)
    return {
      success: false,
      items: [],
      error: "Failed to get unresolved items",
    }
  }
}

const createWeeklyClosureTasksSchema = z.object({
  weekKey: z.string().regex(/^\d{4}-W\d{1,2}$/, "weekKey must be in YYYY-W## format"),
  items: z.array(
    z.object({
      text: z.string().min(1),
      count: z.number().int().positive(),
    })
  ),
})

/**
 * Create tasks from selected unresolved items
 * @param data - weekKey and array of items to convert
 * @returns Number of tasks created
 */
export async function createWeeklyClosureTasks(
  data: z.infer<typeof createWeeklyClosureTasksSchema>
) {
  try {
    const validated = createWeeklyClosureTasksSchema.parse(data)

    if (validated.items.length === 0) {
      return {
        success: true,
        createdCount: 0,
      }
    }

    const todayDayKey = getTodayDayKey()

    // Get existing tasks for today to check for duplicates
    const existingTasks = await prisma.entry.findMany({
      where: {
        type: EntryType.TASK,
        dayKey: todayDayKey,
      },
      select: {
        title: true,
        rawMeta: true,
      },
    })

    // Create a set of existing normalized titles with source=weekly_review
    const existingNormalizedTitles = new Set<string>()
    for (const task of existingTasks) {
      if (task.rawMeta && task.title) {
        try {
          const meta = JSON.parse(task.rawMeta)
          if (meta.source === "weekly_review" && meta.weekKey === validated.weekKey) {
            existingNormalizedTitles.add(normalizeTextForDedup(task.title))
          }
        } catch {
          // Invalid JSON, skip
        }
      }
    }

    let createdCount = 0

    for (const item of validated.items) {
      const trimmedText = item.text.trim()
      if (!trimmedText) continue

      // Create title (max 80 chars)
      const title = trimmedText.length > 80 ? trimmedText.substring(0, 80) : trimmedText

      // Check for duplicate (normalized comparison)
      const normalizedTitle = normalizeTextForDedup(title)
      if (existingNormalizedTitles.has(normalizedTitle)) {
        continue
      }

      // Create task
      try {
        await prisma.entry.create({
          data: {
            type: EntryType.TASK,
            title,
            content: trimmedText, // Full text as content
            dayKey: todayDayKey,
            rawMeta: JSON.stringify({
              source: "weekly_review",
              weekKey: validated.weekKey,
              frequency: item.count,
            }),
          },
        })
        createdCount++
        existingNormalizedTitles.add(normalizedTitle) // Add to set to prevent duplicates in same batch
      } catch (error) {
        console.error("Error creating task from unresolved item:", error)
        // Continue with next task
      }
    }

    // Revalidate paths
    try {
      revalidatePath("/")
      revalidatePath("/weekly")
    } catch {
      // Ignore if not in Next.js request context
    }

    return {
      success: true,
      createdCount,
    }
  } catch (error) {
    console.error("Error creating weekly closure tasks:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        createdCount: 0,
        error: error.issues,
      }
    }
    return {
      success: false,
      createdCount: 0,
      error: "Failed to create tasks",
    }
  }
}


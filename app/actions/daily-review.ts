"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getTodayDayKey, getYesterdayDayKey, getDayKey, extractWhatMatteredHighlight } from "@/lib/utils"

/**
 * Get entries for a specific day, newest first
 * Includes tags and people relations
 */
export async function getEntriesForDay(dayKey: string) {
  try {
    const entries = await prisma.entry.findMany({
      where: { dayKey },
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

    return {
      success: true,
      entries,
    }
  } catch (error) {
    console.error("Error fetching entries for day:", error)
    return {
      success: false,
      entries: [],
      error: "Failed to fetch entries",
    }
  }
}

const saveDailyReflectionSchema = z.object({
  dayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dayKey must be in YYYY-MM-DD format"),
  mattered: z.string().min(1, "mattered is required"),
  unresolved: z.string().min(1, "unresolved is required"),
  next: z.string().min(1, "next is required"),
  linkedEntryIds: z.array(z.string()).default([]),
  convertToTasks: z.boolean().default(false),
})

/**
 * Save a daily reflection entry
 * 
 * If a reflection already exists today for the same reviewedDayKey, it will be updated instead of creating a duplicate.
 * 
 * @param data - Reflection data including dayKey (yesterday), content sections, and linked entries
 * @returns Created or updated reflection entry ID
 */
export async function saveDailyReflection(
  data: z.infer<typeof saveDailyReflectionSchema>
) {
  try {
    const validated = saveDailyReflectionSchema.parse(data)

    // Get today's dayKey (reflection is written today)
    const todayDayKey = getTodayDayKey()

    // Format the content as markdown
    const content = `## What Mattered

${validated.mattered}

## What's Unresolved

${validated.unresolved}

## What's Next

${validated.next}`

    // Format title: "Daily Review — YYYY-MM-DD"
    const title = `Daily Review — ${validated.dayKey}`

    // Check if a reflection already exists for this reviewedDayKey created today
    const existingReflections = await prisma.entry.findMany({
      where: {
        type: EntryType.REFLECTION,
        dayKey: todayDayKey,
      },
    })

    let existingReflection = null
    for (const reflection of existingReflections) {
      if (reflection.rawMeta) {
        try {
          const meta = JSON.parse(reflection.rawMeta)
          if (meta.reviewedDayKey === validated.dayKey) {
            existingReflection = reflection
            break
          }
        } catch {
          // Invalid JSON, skip
        }
      }
    }

    let reflection
    if (existingReflection) {
      // Update existing reflection
      // First, delete existing ReflectionLinks
      await prisma.reflectionLink.deleteMany({
        where: { reflectionId: existingReflection.id },
      })

      // Update the reflection entry
      reflection = await prisma.entry.update({
        where: { id: existingReflection.id },
        data: {
          title,
          content,
          rawMeta: JSON.stringify({
            reviewedDayKey: validated.dayKey,
            linkedCount: validated.linkedEntryIds.length,
          }),
        },
      })
    } else {
      // Create new reflection entry
      reflection = await prisma.entry.create({
        data: {
          type: EntryType.REFLECTION,
          title,
          content,
          dayKey: todayDayKey,
          sourceApp: "Capsule",
          rawMeta: JSON.stringify({
            reviewedDayKey: validated.dayKey,
            linkedCount: validated.linkedEntryIds.length,
          }),
        },
      })
    }

    // Create ReflectionLink entries for all linked entries
    if (validated.linkedEntryIds.length > 0) {
      await prisma.reflectionLink.createMany({
        data: validated.linkedEntryIds.map((entryId) => ({
          reflectionId: reflection.id,
          entryId,
        })),
      })
    }

    // Revalidate paths (only works in Next.js request context)
    try {
      revalidatePath("/")
      revalidatePath("/timeline")
    } catch {
      // Ignore if not in Next.js request context (e.g., in tests)
    }

    return {
      success: true,
      reflectionId: reflection.id,
      updated: !!existingReflection,
    }
  } catch (error) {
    console.error("Error saving daily reflection:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
  return {
    success: false,
    error: "Failed to save daily reflection",
  }
  }
}

/**
 * Check if a reflection exists for yesterday (saved today)
 */
export async function getReflectionForYesterday(yesterdayKey: string) {
  try {
    const todayDayKey = getTodayDayKey()

    // Find reflection entries created today that review yesterday
    const reflections = await prisma.entry.findMany({
      where: {
        type: EntryType.REFLECTION,
        dayKey: todayDayKey,
      },
      orderBy: { createdAt: "desc" },
      take: 1,
    })

    // Check if any reflection has reviewedDayKey matching yesterday
    for (const reflection of reflections) {
      if (reflection.rawMeta) {
        try {
          const meta = JSON.parse(reflection.rawMeta)
          if (meta.reviewedDayKey === yesterdayKey) {
            return {
              success: true,
              reflection: {
                id: reflection.id,
                title: reflection.title,
                createdAt: reflection.createdAt,
              },
            }
          }
        } catch {
          // Invalid JSON, skip
        }
      }
    }

    return {
      success: true,
      reflection: null,
    }
  } catch (error) {
    console.error("Error checking reflection for yesterday:", error)
    return {
      success: false,
      reflection: null,
    }
  }
}


/**
 * Check if today has a reflection already
 */
export async function hasTodayReflection() {
  try {
    const todayDayKey = getTodayDayKey()

    const count = await prisma.entry.count({
      where: {
        type: EntryType.REFLECTION,
        dayKey: todayDayKey,
      },
    })

    return {
      success: true,
      hasReflection: count > 0,
    }
  } catch (error) {
    console.error("Error checking today reflection:", error)
    return {
      success: false,
      hasReflection: false,
    }
  }
}

/**
 * Get count of entries for a specific day
 */
export async function getDayEntryCount(dayKey: string) {
  try {
    const count = await prisma.entry.count({
      where: { dayKey },
    })

    return {
      success: true,
      count,
    }
  } catch (error) {
    console.error("Error counting day entries:", error)
    return {
      success: false,
      count: 0,
    }
  }
}

/**
 * Get entries linked to a reflection
 */
export async function getLinkedEntries(reflectionId: string) {
  try {
    const links = await prisma.reflectionLink.findMany({
      where: { reflectionId },
      include: {
        entry: {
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

    const entries = links.map((link) => link.entry)

    return {
      success: true,
      entries,
    }
  } catch (error) {
    console.error("Error fetching linked entries:", error)
    return {
      success: false,
      entries: [],
    }
  }
}

/**
 * Get the most recent reflection entry
 */
export async function getLatestReflection() {
  try {
    const reflection = await prisma.entry.findFirst({
      where: {
        type: EntryType.REFLECTION,
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    if (!reflection) {
      return {
        success: true,
        reflection: null,
        highlight: null,
      }
    }

    const highlight = extractWhatMatteredHighlight(reflection.content)

    return {
      success: true,
      reflection,
      highlight,
    }
  } catch (error) {
    console.error("Error getting latest reflection:", error)
    return {
      success: false,
      reflection: null,
      highlight: null,
    }
  }
}

/**
 * Get reflections that mention an entry
 */
export async function getReflectionsMentioningEntry(entryId: string) {
  try {
    const links = await prisma.reflectionLink.findMany({
      where: { entryId },
      include: {
        reflection: {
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
      orderBy: { createdAt: "desc" },
    })

    const reflections = links.map((link) => link.reflection)

    return {
      success: true,
      reflections,
    }
  } catch (error) {
    console.error("Error fetching reflections mentioning entry:", error)
    return {
      success: false,
      reflections: [],
    }
  }
}

/**
 * Get or create a draft review state
 */
export async function getOrCreateDraft(reviewedDayKey: string) {
  try {
    const todayDayKey = getTodayDayKey()

    // Try to find existing draft
    let draft = await prisma.reviewState.findUnique({
      where: {
        dayKey_reviewedDayKey: {
          dayKey: todayDayKey,
          reviewedDayKey,
        },
      },
    })

    // Create if doesn't exist
    if (!draft) {
      draft = await prisma.reviewState.create({
        data: {
          dayKey: todayDayKey,
          reviewedDayKey,
          mattered: "",
          unresolved: "",
          next: "",
          linkedEntryIds: JSON.stringify([]),
        },
      })
    }

    // Parse linkedEntryIds
    let linkedEntryIds: string[] = []
    try {
      linkedEntryIds = JSON.parse(draft.linkedEntryIds || "[]")
    } catch {
      linkedEntryIds = []
    }

    return {
      success: true,
      draft: {
        id: draft.id,
        mattered: draft.mattered,
        unresolved: draft.unresolved,
        next: draft.next,
        linkedEntryIds,
        updatedAt: draft.updatedAt,
        createdAt: draft.createdAt,
      },
    }
  } catch (error) {
    console.error("Error getting or creating draft:", error)
    return {
      success: false,
      draft: null,
      error: "Failed to get or create draft",
    }
  }
}

/**
 * Update a draft review state
 */
const updateDraftSchema = z.object({
  reviewedDayKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "dayKey must be in YYYY-MM-DD format"),
  mattered: z.string().optional(),
  unresolved: z.string().optional(),
  next: z.string().optional(),
  linkedEntryIds: z.array(z.string()).optional(),
})

export async function updateDraft(
  data: z.infer<typeof updateDraftSchema>
) {
  try {
    const validated = updateDraftSchema.parse(data)
    const todayDayKey = getTodayDayKey()

    const updateData: any = {}
    if (validated.mattered !== undefined) {
      updateData.mattered = validated.mattered
    }
    if (validated.unresolved !== undefined) {
      updateData.unresolved = validated.unresolved
    }
    if (validated.next !== undefined) {
      updateData.next = validated.next
    }
    if (validated.linkedEntryIds !== undefined) {
      updateData.linkedEntryIds = JSON.stringify(validated.linkedEntryIds)
    }

    const draft = await prisma.reviewState.upsert({
      where: {
        dayKey_reviewedDayKey: {
          dayKey: todayDayKey,
          reviewedDayKey: validated.reviewedDayKey,
        },
      },
      update: updateData,
      create: {
        dayKey: todayDayKey,
        reviewedDayKey: validated.reviewedDayKey,
        mattered: validated.mattered || "",
        unresolved: validated.unresolved || "",
        next: validated.next || "",
        linkedEntryIds: JSON.stringify(validated.linkedEntryIds || []),
      },
    })

    return {
      success: true,
      draft: {
        id: draft.id,
        mattered: draft.mattered,
        unresolved: draft.unresolved,
        next: draft.next,
        linkedEntryIds: JSON.parse(draft.linkedEntryIds || "[]"),
      },
    }
  } catch (error) {
    console.error("Error updating draft:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to update draft",
    }
  }
}

/**
 * Parse unresolved text into task items
 * Splits on newlines, hyphens, and numbered lists
 */
function parseUnresolvedToTasks(unresolved: string): string[] {
  if (!unresolved.trim()) {
    return []
  }

  const tasks: string[] = []
  const lines = unresolved.split(/\n/)

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue

    // Check for numbered list (1. 2. 3. etc or 1) 2) 3) etc)
    const numberedMatch = trimmed.match(/^\d+[.)]\s*(.+)$/)
    if (numberedMatch) {
      tasks.push(numberedMatch[1].trim())
      continue
    }

    // Check for bullet points (-, *, •)
    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/)
    if (bulletMatch) {
      tasks.push(bulletMatch[1].trim())
      continue
    }

    // If line doesn't match patterns but has content, use it as-is
    if (trimmed.length > 0) {
      tasks.push(trimmed)
    }
  }

  return tasks.filter((task) => task.length > 0)
}

/**
 * Create tasks from unresolved items
 * Returns the number of tasks created (excluding duplicates)
 */
async function createTasksFromUnresolved(
  unresolved: string,
  reviewedDayKey: string,
  todayDayKey: string
): Promise<number> {
  const taskItems = parseUnresolvedToTasks(unresolved)
  if (taskItems.length === 0) {
    return 0
  }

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

  // Create a set of existing task titles with source=daily_review (case-insensitive for duplicate detection)
  const existingTitles = new Set<string>()
  for (const task of existingTasks) {
    if (task.rawMeta) {
      try {
        const meta = JSON.parse(task.rawMeta)
        if (meta.source === "daily_review" && task.title) {
          existingTitles.add(task.title.toLowerCase().trim())
        }
      } catch {
        // Invalid JSON, skip
      }
    }
  }

  let createdCount = 0

  for (const taskText of taskItems) {
    const trimmedTask = taskText.trim()
    if (!trimmedTask) continue

    // Create title (max 80 chars)
    const title = trimmedTask.length > 80 ? trimmedTask.substring(0, 80) : trimmedTask

    // Check for duplicate (case-insensitive)
    if (existingTitles.has(title.toLowerCase())) {
      continue
    }

    // Create task
    try {
      await prisma.entry.create({
        data: {
          type: EntryType.TASK,
          title,
          content: trimmedTask, // Full text as content
          dayKey: todayDayKey,
          rawMeta: JSON.stringify({
            source: "daily_review",
            reviewedDayKey,
          }),
        },
      })
      createdCount++
      existingTitles.add(title.toLowerCase()) // Add to set to prevent duplicates in same batch
    } catch (error) {
      console.error("Error creating task from unresolved:", error)
      // Continue with next task
    }
  }

  return createdCount
}

/**
 * Finalize a draft by creating the reflection and deleting the draft
 */
export async function finalizeDraft(
  data: z.infer<typeof saveDailyReflectionSchema>
) {
  try {
    const validated = saveDailyReflectionSchema.parse(data)
    const todayDayKey = getTodayDayKey()

    // Create/update the reflection (this handles duplicate prevention)
    const reflectionResult = await saveDailyReflection(validated)

    if (!reflectionResult.success) {
      return reflectionResult
    }

    // Create tasks from unresolved if toggle is enabled
    let tasksCreated = 0
    if (validated.convertToTasks && validated.unresolved.trim()) {
      tasksCreated = await createTasksFromUnresolved(
        validated.unresolved,
        validated.dayKey,
        todayDayKey
      )
    }

    // Delete the draft
    try {
      await prisma.reviewState.delete({
        where: {
          dayKey_reviewedDayKey: {
            dayKey: todayDayKey,
            reviewedDayKey: validated.dayKey,
          },
        },
      })
    } catch (error) {
      // Draft might not exist, that's okay
      console.log("Note: Draft not found for deletion (may have already been deleted)")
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
      reflectionId: reflectionResult.reflectionId,
      updated: reflectionResult.updated,
      tasksCreated,
    }
  } catch (error) {
    console.error("Error finalizing draft:", error)
    if (error instanceof z.ZodError) {
      return {
        success: false,
        error: error.issues,
      }
    }
    return {
      success: false,
      error: "Failed to finalize draft",
    }
  }
}

/**
 * Get review streak information
 * A day counts as "review completed" if there is a REFLECTION entry created on that dayKey.
 * A streak is consecutive dayKeys (in local time) with at least 1 reflection.
 */
export async function getReviewStreak() {
  try {
    const todayDayKey = getTodayDayKey()
    const yesterdayKey = getYesterdayDayKey()

    // Get all reflection entries, ordered by dayKey descending
    const reflections = await prisma.entry.findMany({
      where: {
        type: EntryType.REFLECTION,
      },
      select: {
        dayKey: true,
      },
      orderBy: {
        dayKey: "desc",
      },
    })

    // Get unique dayKeys that have reflections (a day counts if it has at least 1 reflection)
    const reviewedDayKeys = new Set<string>()
    reflections.forEach((reflection) => {
      reviewedDayKeys.add(reflection.dayKey)
    })

    if (reviewedDayKeys.size === 0) {
      return {
        success: true,
        currentStreak: 0,
        lastReviewDayKey: null,
        reviewedYesterdayToday: false,
      }
    }

    // Convert to sorted array (descending)
    const sortedDayKeys = Array.from(reviewedDayKeys).sort().reverse()
    const lastReviewDayKey = sortedDayKeys[0]

    // Calculate streak: count consecutive days backwards from today
    // A streak is consecutive dayKeys with at least 1 reflection
    let currentStreak = 0
    const today = new Date()
    
    // Check if today has a reflection
    if (reviewedDayKeys.has(todayDayKey)) {
      // Start counting from today
      currentStreak = 1
      
      // Count backwards day by day
      for (let i = 1; i < 365; i++) { // Max 365 days to prevent infinite loops
        const checkDate = new Date(today)
        checkDate.setDate(checkDate.getDate() - i)
        const checkDayKey = getDayKey(checkDate)
        
        if (reviewedDayKeys.has(checkDayKey)) {
          currentStreak++
        } else {
          // Gap found, streak ends
          break
        }
      }
    } else {
      // Today doesn't have a reflection, check if yesterday does
      // If yesterday has a reflection, the streak continues (but doesn't include today yet)
      if (reviewedDayKeys.has(yesterdayKey)) {
        currentStreak = 1
        
        // Count backwards from day before yesterday
        for (let i = 2; i < 365; i++) {
          const checkDate = new Date(today)
          checkDate.setDate(checkDate.getDate() - i)
          const checkDayKey = getDayKey(checkDate)
          
          if (reviewedDayKeys.has(checkDayKey)) {
            currentStreak++
          } else {
            // Gap found, streak ends
            break
          }
        }
      } else {
        // No streak - neither today nor yesterday have reflections
        currentStreak = 0
      }
    }

    // Check if today has a reflection about yesterday
    const todayReflections = await prisma.entry.findMany({
      where: {
        type: EntryType.REFLECTION,
        dayKey: todayDayKey,
      },
      select: {
        rawMeta: true,
      },
    })

    let reviewedYesterdayToday = false
    for (const reflection of todayReflections) {
      if (reflection.rawMeta) {
        try {
          const meta = JSON.parse(reflection.rawMeta)
          if (meta.reviewedDayKey === yesterdayKey) {
            reviewedYesterdayToday = true
            break
          }
        } catch {
          // Invalid JSON, skip
        }
      }
    }

    return {
      success: true,
      currentStreak,
      lastReviewDayKey,
      reviewedYesterdayToday,
    }
  } catch (error) {
    console.error("Error getting review streak:", error)
    return {
      success: false,
      currentStreak: 0,
      lastReviewDayKey: null,
      reviewedYesterdayToday: false,
    }
  }
}


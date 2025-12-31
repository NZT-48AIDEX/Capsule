"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getTodayDayKey } from "@/lib/utils"
import { getAISettings } from "./settings"
import { upsertEmbedding } from "./embeddings"

const entrySchema = z.object({
  type: z.nativeEnum(EntryType),
  title: z.string().optional(),
  content: z.string().optional(),
  url: z.string().url().optional().or(z.literal("")),
  sourceApp: z.string().optional(),
  mood: z.string().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  tagIds: z.array(z.string()).default([]),
  personIds: z.array(z.string()).default([]),
  projectId: z.string().optional().nullable(),
})

const updateEntrySchema = z.object({
  id: z.string(),
  type: z.nativeEnum(EntryType),
  title: z.string().optional(),
  content: z.string().optional(),
  url: z.string().url().optional().or(z.literal("")),
  sourceApp: z.string().optional(),
  mood: z.string().optional(),
  energy: z.number().int().min(1).max(10).optional(),
  tagIds: z.array(z.string()).default([]),
  personIds: z.array(z.string()).default([]),
})

export async function createEntry(data: z.infer<typeof entrySchema>) {
  try {
    const validated = entrySchema.parse(data)

    // Get dayKey from local time (YYYY-MM-DD)
    const dayKey = getTodayDayKey()

    // Create entry with relations
    const entry = await prisma.entry.create({
      data: {
        type: validated.type,
        title: validated.title || null,
        content: validated.content || null,
        url: validated.url || null,
        sourceApp: validated.sourceApp || null,
        mood: validated.mood || null,
        energy: validated.energy || null,
        dayKey,
        projectId: validated.projectId || null,
        tags: {
          create: validated.tagIds.map((tagId) => ({
            tagId,
          })),
        },
        persons: {
          create: validated.personIds.map((personId) => ({
            personId,
          })),
        },
      },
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

    revalidatePath("/capture")
    revalidatePath("/")

    // Generate embedding in background
    const entryText = [entry.title, entry.content, entry.url]
      .filter(Boolean)
      .join(" ")
    
    if (entryText.trim()) {
      upsertEmbedding(entry.id, entryText).catch((error) => {
        console.error("Error generating embedding:", error)
      })
    }

    // Trigger AI tagging in background for NOTE/LINK/TASK entries
    if (
      entry.type === EntryType.NOTE ||
      entry.type === EntryType.LINK ||
      entry.type === EntryType.TASK
    ) {
      // Don't await - run in background
      triggerAITagging(entry.id, entry.type, entry.title, entry.content, entry.url).catch(
        (error) => {
          console.error("Error in background AI tagging:", error)
        }
      )
    }

    return { success: true, entry }
  } catch (error) {
    console.error("Error creating entry:", error)
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues }
    }
    return { success: false, error: "Failed to create entry" }
  }
}

export async function updateEntry(data: z.infer<typeof updateEntrySchema>) {
  try {
    const validated = updateEntrySchema.parse(data)

    // First, delete existing relations
    await prisma.entryTag.deleteMany({
      where: { entryId: validated.id },
    })
    await prisma.entryPerson.deleteMany({
      where: { entryId: validated.id },
    })

    // Update entry and create new relations
    const entry = await prisma.entry.update({
      where: { id: validated.id },
      data: {
        type: validated.type,
        title: validated.title || null,
        content: validated.content || null,
        url: validated.url || null,
        sourceApp: validated.sourceApp || null,
        mood: validated.mood || null,
        energy: validated.energy || null,
        tags: {
          create: validated.tagIds.map((tagId) => ({
            tagId,
          })),
        },
        persons: {
          create: validated.personIds.map((personId) => ({
            personId,
          })),
        },
      },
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

    revalidatePath("/capture")
    revalidatePath("/")
    revalidatePath("/search")
    revalidatePath("/timeline")

    // Update embedding in background
    const entryText = [entry.title, entry.content, entry.url]
      .filter(Boolean)
      .join(" ")
    
    if (entryText.trim()) {
      upsertEmbedding(entry.id, entryText).catch((error) => {
        console.error("Error updating embedding:", error)
      })
    }

    return { success: true, entry }
  } catch (error) {
    console.error("Error updating entry:", error)
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues }
    }
    return { success: false, error: "Failed to update entry" }
  }
}

export async function deleteEntry(entryId: string) {
  try {
    // Delete relations first (cascade should handle this, but being explicit)
    await prisma.entryTag.deleteMany({
      where: { entryId },
    })
    await prisma.entryPerson.deleteMany({
      where: { entryId },
    })
    await prisma.embedding.deleteMany({
      where: { entryId },
    })

    // Delete entry
    await prisma.entry.delete({
      where: { id: entryId },
    })

    revalidatePath("/capture")
    revalidatePath("/")
    revalidatePath("/search")
    revalidatePath("/timeline")

    return { success: true }
  } catch (error) {
    console.error("Error deleting entry:", error)
    return { success: false, error: "Failed to delete entry" }
  }
}

export async function getRecentEntries(limit = 10) {
  try {
    const entries = await prisma.entry.findMany({
      take: limit,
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
    console.error("Error fetching recent entries:", error)
    return { success: false, entries: [] }
  }
}

async function triggerAITagging(
  entryId: string,
  type: EntryType,
  title: string | null,
  content: string | null,
  url: string | null
) {
  try {
    // Check if AI tagging is enabled
    const settings = await getAISettings()
    if (!settings.enabled) {
      return
    }

    // Call the tagging API using internal fetch
    // Use environment variable or default to localhost for development
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")
    
    const response = await fetch(`${baseUrl}/api/ollama/tagging`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        entryId,
        type,
        title,
        content,
        url,
      }),
    })

    if (!response.ok) {
      throw new Error(`Tagging API returned ${response.status}`)
    }

    const data = await response.json()

    if (!data.success) {
      throw new Error(data.error || "Tagging failed")
    }

    // Get current rawMeta
    const entry = await prisma.entry.findUnique({
      where: { id: entryId },
      select: { rawMeta: true },
    })

    let rawMeta: any = {}
    if (entry?.rawMeta) {
      try {
        rawMeta = JSON.parse(entry.rawMeta)
      } catch {
        rawMeta = {}
      }
    }

    // Add AI results
    rawMeta.ai = data.result

    // Update entry with AI results
    await prisma.entry.update({
      where: { id: entryId },
      data: {
        rawMeta: JSON.stringify(rawMeta),
      },
    })

    console.log(`AI tagging completed for entry ${entryId}`)
  } catch (error) {
    console.error(`Error in AI tagging for entry ${entryId}:`, error)
    // Don't throw - this is a background operation
  }
}

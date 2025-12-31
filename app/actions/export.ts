"use server"

import { prisma } from "@/lib/prisma"

export async function exportData() {
  try {
    // Fetch all data
    const [entries, tags, people, settings, embeddings] = await Promise.all([
      prisma.entry.findMany({
        include: {
          tags: {
            include: { tag: true },
          },
          persons: {
            include: { person: true },
          },
        },
        orderBy: { createdAt: "asc" },
      }),
      prisma.tag.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.person.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.settings.findMany(),
      prisma.embedding.findMany({
        select: {
          id: true,
          entryId: true,
          vector: true,
          model: true,
          createdAt: true,
        },
      }),
    ])

    // Build relations
    const entryTags = entries.flatMap((entry) =>
      entry.tags.map((et) => ({
        entryId: entry.id,
        tagId: et.tag.id,
      }))
    )

    const entryPeople = entries.flatMap((entry) =>
      entry.persons.map((ep) => ({
        entryId: entry.id,
        personId: ep.person.id,
      }))
    )

    // Clean up entries (remove relations, they're separate)
    const cleanEntries = entries.map((entry) => {
      const { tags, persons, ...entryData } = entry
      return entryData
    })

    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      data: {
        entries: cleanEntries,
        tags,
        people,
        entryTags,
        entryPeople,
        settings,
        embeddings,
      },
    }

    return {
      success: true,
      data: exportData,
    }
  } catch (error) {
    console.error("Error exporting data:", error)
    return {
      success: false,
      error: "Failed to export data",
    }
  }
}


"use server"

import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { EntryType } from "@prisma/client"

// Validation schemas
const entrySchema = z.object({
  id: z.string(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
  type: z.nativeEnum(EntryType),
  title: z.string().nullable(),
  content: z.string().nullable(),
  url: z.string().nullable(),
  sourceApp: z.string().nullable(),
  mood: z.string().nullable(),
  energy: z.number().int().nullable(),
  dayKey: z.string(),
  rawMeta: z.string().nullable(),
  isDone: z.boolean().optional(),
  doneAt: z.string().nullable().or(z.date().nullable()).optional(),
})

const tagSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string().nullable(),
})

const personSchema = z.object({
  id: z.string(),
  name: z.string(),
  notes: z.string().nullable(),
})

const entryTagSchema = z.object({
  entryId: z.string(),
  tagId: z.string(),
})

const entryPersonSchema = z.object({
  entryId: z.string(),
  personId: z.string(),
})

const settingSchema = z.object({
  id: z.string(),
  key: z.string(),
  value: z.string(),
  createdAt: z.string().or(z.date()),
  updatedAt: z.string().or(z.date()),
})

const embeddingSchema = z.object({
  id: z.string(),
  entryId: z.string(),
  vector: z.string(),
  model: z.string(),
  createdAt: z.string().or(z.date()),
})

const importDataSchema = z.object({
  version: z.string().optional(),
  exportedAt: z.string().optional(),
  data: z.object({
    entries: z.array(entrySchema),
    tags: z.array(tagSchema),
    people: z.array(personSchema),
    entryTags: z.array(entryTagSchema),
    entryPeople: z.array(entryPersonSchema),
    settings: z.array(settingSchema).optional(),
    embeddings: z.array(embeddingSchema).optional(),
  }),
})

interface ImportResult {
  success: boolean
  stats?: {
    entries: { created: number; updated: number; skipped: number }
    tags: { created: number; updated: number; skipped: number }
    people: { created: number; updated: number; skipped: number }
    relations: { tags: number; people: number }
    settings: { created: number; updated: number }
    embeddings: { created: number; updated: number }
  }
  errors?: string[]
  integrityReport?: {
    orphanedEntryTags: number
    orphanedEntryPeople: number
    missingEmbeddings: number
    duplicateEntries: number
    duplicateTags: number
    duplicatePeople: number
  }
}

export async function importData(jsonData: unknown): Promise<ImportResult> {
  const errors: string[] = []
  const stats = {
    entries: { created: 0, updated: 0, skipped: 0 },
    tags: { created: 0, updated: 0, skipped: 0 },
    people: { created: 0, updated: 0, skipped: 0 },
    relations: { tags: 0, people: 0 },
    settings: { created: 0, updated: 0 },
    embeddings: { created: 0, updated: 0 },
  }

  try {
    // Validate data structure
    const validated = importDataSchema.parse(jsonData)
    const { data } = validated

    // Start transaction-like operations
    // Note: SQLite doesn't support transactions well, so we'll do sequential operations

    // Step 1: Import/merge tags (dedupe by name)
    const tagNameMap = new Map<string, string>() // oldId -> newId
    const existingTags = await prisma.tag.findMany()
    const existingTagNames = new Set(existingTags.map((t) => t.name.toLowerCase()))

    for (const tag of data.tags) {
      const existingTag = existingTags.find(
        (t) => t.name.toLowerCase() === tag.name.toLowerCase()
      )

      if (existingTag) {
        // Update existing tag
        await prisma.tag.update({
          where: { id: existingTag.id },
          data: {
            color: tag.color || existingTag.color,
          },
        })
        tagNameMap.set(tag.id, existingTag.id)
        stats.tags.updated++
      } else {
        // Create new tag
        const newTag = await prisma.tag.create({
          data: {
            name: tag.name,
            color: tag.color,
          },
        })
        tagNameMap.set(tag.id, newTag.id)
        stats.tags.created++
      }
    }

    // Step 2: Import/merge people (dedupe by name)
    const personNameMap = new Map<string, string>() // oldId -> newId
    const existingPeople = await prisma.person.findMany()
    const existingPersonNames = new Set(existingPeople.map((p) => p.name.toLowerCase()))

    for (const person of data.people) {
      const existingPerson = existingPeople.find(
        (p) => p.name.toLowerCase() === person.name.toLowerCase()
      )

      if (existingPerson) {
        // Update existing person
        await prisma.person.update({
          where: { id: existingPerson.id },
          data: {
            notes: person.notes || existingPerson.notes,
          },
        })
        personNameMap.set(person.id, existingPerson.id)
        stats.people.updated++
      } else {
        // Create new person
        const newPerson = await prisma.person.create({
          data: {
            name: person.name,
            notes: person.notes,
          },
        })
        personNameMap.set(person.id, newPerson.id)
        stats.people.created++
      }
    }

    // Step 3: Import/merge entries (by id)
    const existingEntries = await prisma.entry.findMany()
    const existingEntryIds = new Set(existingEntries.map((e) => e.id))

    for (const entry of data.entries) {
      const entryData = {
        type: entry.type,
        title: entry.title,
        content: entry.content,
        url: entry.url,
        sourceApp: entry.sourceApp,
        mood: entry.mood,
        energy: entry.energy,
        dayKey: entry.dayKey,
        rawMeta: entry.rawMeta,
        isDone: entry.isDone ?? false,
        doneAt: entry.doneAt
          ? typeof entry.doneAt === "string"
            ? new Date(entry.doneAt)
            : entry.doneAt
          : null,
        createdAt:
          typeof entry.createdAt === "string"
            ? new Date(entry.createdAt)
            : entry.createdAt,
        updatedAt:
          typeof entry.updatedAt === "string"
            ? new Date(entry.updatedAt)
            : entry.updatedAt,
      }

      if (existingEntryIds.has(entry.id)) {
        // Update existing entry
        await prisma.entry.update({
          where: { id: entry.id },
          data: entryData,
        })
        stats.entries.updated++
      } else {
        // Create new entry
        await prisma.entry.create({
          data: {
            id: entry.id,
            ...entryData,
          },
        })
        stats.entries.created++
      }
    }

    // Step 4: Import relations (entryTags, entryPeople)
    // Delete existing relations for imported entries
    const importedEntryIds = new Set(data.entries.map((e) => e.id))
    await prisma.entryTag.deleteMany({
      where: { entryId: { in: Array.from(importedEntryIds) } },
    })
    await prisma.entryPerson.deleteMany({
      where: { entryId: { in: Array.from(importedEntryIds) } },
    })

    // Create new relations with mapped IDs
    for (const relation of data.entryTags) {
      const newTagId = tagNameMap.get(relation.tagId)
      const entryExists = importedEntryIds.has(relation.entryId)

      if (newTagId && entryExists) {
        try {
          await prisma.entryTag.create({
            data: {
              entryId: relation.entryId,
              tagId: newTagId,
            },
          })
          stats.relations.tags++
        } catch (error) {
          // Relation might already exist, skip
        }
      }
    }

    for (const relation of data.entryPeople) {
      const newPersonId = personNameMap.get(relation.personId)
      const entryExists = importedEntryIds.has(relation.entryId)

      if (newPersonId && entryExists) {
        try {
          await prisma.entryPerson.create({
            data: {
              entryId: relation.entryId,
              personId: newPersonId,
            },
          })
          stats.relations.people++
        } catch (error) {
          // Relation might already exist, skip
        }
      }
    }

    // Step 5: Import settings
    if (data.settings) {
      for (const setting of data.settings) {
        await prisma.settings.upsert({
          where: { key: setting.key },
          update: {
            value: setting.value,
          },
          create: {
            key: setting.key,
            value: setting.value,
          },
        })
        stats.settings.updated++
      }
    }

    // Step 6: Import embeddings
    if (data.embeddings) {
      for (const embedding of data.embeddings) {
        const embeddingData = {
          vector: embedding.vector,
          model: embedding.model,
          createdAt:
            typeof embedding.createdAt === "string"
              ? new Date(embedding.createdAt)
              : embedding.createdAt,
        }

        await prisma.embedding.upsert({
          where: { entryId: embedding.entryId },
          update: embeddingData,
          create: {
            id: embedding.id,
            entryId: embedding.entryId,
            ...embeddingData,
          },
        })
        stats.embeddings.updated++
      }
    }

    // Generate integrity report
    const integrityReport = await generateIntegrityReport(
      data.entries.map((e) => e.id),
      Array.from(tagNameMap.values()),
      Array.from(personNameMap.values())
    )

    return {
      success: true,
      stats,
      integrityReport,
    }
  } catch (error) {
    console.error("Error importing data:", error)
    if (error instanceof z.ZodError) {
      errors.push(...error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`))
    } else {
      errors.push(error instanceof Error ? error.message : "Unknown error")
    }
    return {
      success: false,
      errors,
    }
  }
}

async function generateIntegrityReport(
  entryIds: string[],
  tagIds: string[],
  personIds: string[]
): Promise<ImportResult["integrityReport"]> {
  // Check for orphaned relations
  const [allEntryTags, allEntryPeople, allEntries, allEmbeddings] = await Promise.all([
    prisma.entryTag.findMany(),
    prisma.entryPerson.findMany(),
    prisma.entry.findMany(),
    prisma.embedding.findMany(),
  ])

  const entryIdSet = new Set(allEntries.map((e) => e.id))
  const tagIdSet = new Set(tagIds)
  const personIdSet = new Set(personIds)
  const embeddingEntryIds = new Set(allEmbeddings.map((e) => e.entryId))

  const orphanedEntryTags = allEntryTags.filter(
    (et) => !entryIdSet.has(et.entryId) || !tagIdSet.has(et.tagId)
  ).length

  const orphanedEntryPeople = allEntryPeople.filter(
    (ep) => !entryIdSet.has(ep.entryId) || !personIdSet.has(ep.personId)
  ).length

  const missingEmbeddings = allEntries.filter(
    (e) => !embeddingEntryIds.has(e.id)
  ).length

  // Check for duplicates
  const entryIdCounts = new Map<string, number>()
  allEntries.forEach((e) => {
    entryIdCounts.set(e.id, (entryIdCounts.get(e.id) || 0) + 1)
  })
  const duplicateEntries = Array.from(entryIdCounts.values()).filter((count) => count > 1).length

  const tagNameCounts = new Map<string, number>()
  const allTags = await prisma.tag.findMany()
  allTags.forEach((t) => {
    const key = t.name.toLowerCase()
    tagNameCounts.set(key, (tagNameCounts.get(key) || 0) + 1)
  })
  const duplicateTags = Array.from(tagNameCounts.values()).filter((count) => count > 1).length

  const personNameCounts = new Map<string, number>()
  const allPeople = await prisma.person.findMany()
  allPeople.forEach((p) => {
    const key = p.name.toLowerCase()
    personNameCounts.set(key, (personNameCounts.get(key) || 0) + 1)
  })
  const duplicatePeople = Array.from(personNameCounts.values()).filter((count) => count > 1).length

  return {
    orphanedEntryTags,
    orphanedEntryPeople,
    missingEmbeddings,
    duplicateEntries,
    duplicateTags,
    duplicatePeople,
  }
}


"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { generateEmbedding, cosineSimilarity } from "./embeddings"

interface SearchFilters {
  query?: string
  type?: EntryType
  tagIds?: string[]
  personIds?: string[]
  dateFrom?: string // YYYY-MM-DD
  dateTo?: string // YYYY-MM-DD
  limit?: number
  offset?: number
  semanticBoost?: boolean // Enable semantic search
}

export async function searchEntries(filters: SearchFilters) {
  try {
    const limit = filters.limit || 50
    const offset = filters.offset || 0
    const semanticBoost = filters.semanticBoost || false
    const query = filters.query?.trim() || ""

    const where: any = {}

    // Step 1: Keyword search to get candidate IDs (limit 200)
    if (query) {
      where.OR = [
        { title: { contains: query } },
        { content: { contains: query } },
        { url: { contains: query } },
      ]
    }

    // Type filter
    if (filters.type) {
      where.type = filters.type
    }

    // Tag filter
    if (filters.tagIds && filters.tagIds.length > 0) {
      where.tags = {
        some: {
          tagId: {
            in: filters.tagIds,
          },
        },
      }
    }

    // Person filter
    if (filters.personIds && filters.personIds.length > 0) {
      where.persons = {
        some: {
          personId: {
            in: filters.personIds,
          },
        },
      }
    }

    // Date range filter
    if (filters.dateFrom || filters.dateTo) {
      where.dayKey = {}
      if (filters.dateFrom) {
        where.dayKey.gte = filters.dateFrom
      }
      if (filters.dateTo) {
        where.dayKey.lte = filters.dateTo
      }
    }

    // Get candidate entries (limit 200 for semantic re-ranking)
    const candidateLimit = semanticBoost && query.length > 3 ? 200 : limit
    const candidates = await prisma.entry.findMany({
      where,
      take: candidateLimit,
      orderBy: { createdAt: "desc" },
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
        project: true,
        embedding: true,
      },
    })

    // Step 2 & 3: Semantic re-ranking if enabled
    let entries = candidates
    if (semanticBoost && query.length > 3 && candidates.length > 0) {
      try {
        // Generate query embedding
        const queryEmbedding = await generateEmbedding(query)

        // Score candidates by cosine similarity
        const scoredCandidates = candidates
          .map((entry) => {
            let similarity = 0
            if (entry.embedding?.vector) {
              try {
                const entryVector = JSON.parse(entry.embedding.vector) as number[]
                similarity = cosineSimilarity(queryEmbedding, entryVector)
              } catch (error) {
                // If embedding parse fails, use keyword match score
                similarity = 0.1
              }
            } else {
              // No embedding available, use low score
              similarity = 0.05
            }

            return {
              entry,
              similarity,
            }
          })
          .sort((a, b) => b.similarity - a.similarity) // Sort by similarity descending
          .slice(0, limit) // Take top N
          .map((item) => item.entry) // Extract entries

        entries = scoredCandidates
      } catch (error) {
        console.error("Error in semantic search, falling back to keyword:", error)
        // Fallback to keyword search if semantic fails
        entries = candidates.slice(0, limit)
      }
    } else {
      // No semantic boost, just take the requested limit
      entries = candidates.slice(0, limit)
    }

    // Get total count for pagination
    const total = await prisma.entry.count({ where })

    return {
      success: true,
      entries,
      total,
      hasMore: offset + entries.length < total,
    }
  } catch (error) {
    console.error("Error searching entries:", error)
    return {
      success: false,
      entries: [],
      total: 0,
      hasMore: false,
    }
  }
}

export async function getSearchFilters() {
  try {
    const [tags, people] = await Promise.all([
      prisma.tag.findMany({
        orderBy: { name: "asc" },
      }),
      prisma.person.findMany({
        orderBy: { name: "asc" },
      }),
    ])

    return {
      success: true,
      tags,
      people,
    }
  } catch (error) {
    console.error("Error fetching search filters:", error)
    return {
      success: false,
      tags: [],
      people: [],
    }
  }
}


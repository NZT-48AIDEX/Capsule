"use server"

import { prisma } from "@/lib/prisma"
import { getAISettings } from "./settings"
import {
  generateHashBasedEmbedding,
  cosineSimilarity,
} from "@/lib/embeddings"

// Re-export for convenience
export { cosineSimilarity }

/**
 * Generate embedding using Ollama or fallback to hash-based placeholder
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const settings = await getAISettings()

    // Try Ollama first if enabled
    if (settings.enabled) {
      try {
        const embedding = await generateOllamaEmbedding(text, settings)
        if (embedding) {
          return embedding
        }
      } catch (error) {
        console.warn("Ollama embedding failed, using fallback:", error)
      }
    }
  } catch (error) {
    console.warn("Error checking AI settings, using fallback:", error)
  }

  // Fallback: hash-based placeholder embedding
  return generateHashBasedEmbedding(text)
}

/**
 * Generate embedding using Ollama API
 */
async function generateOllamaEmbedding(
  text: string,
  settings: { baseUrl: string; model: string }
): Promise<number[] | null> {
  try {
    // Use the embeddings endpoint if available, otherwise use generate with special prompt
    const response = await fetch(`${settings.baseUrl}/api/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: settings.model,
        prompt: text.substring(0, 5000), // Limit text length
      }),
      signal: AbortSignal.timeout(10000), // 10 second timeout
    })

    if (!response.ok) {
      // If embeddings endpoint doesn't exist, return null to use fallback
      if (response.status === 404) {
        return null
      }
      throw new Error(`Ollama API returned ${response.status}`)
    }

    const data = await response.json()
    const embedding = data.embedding

    if (!Array.isArray(embedding) || embedding.length === 0) {
      return null
    }

    return embedding as number[]
  } catch (error) {
    console.error("Ollama embedding error:", error)
    return null
  }
}

/**
 * Create or update embedding for an entry
 */
export async function upsertEmbedding(
  entryId: string,
  text: string
): Promise<void> {
  try {
    const embedding = await generateEmbedding(text)

    await prisma.embedding.upsert({
      where: { entryId },
      update: {
        vector: JSON.stringify(embedding),
        model: "ollama-fallback",
      },
      create: {
        entryId,
        vector: JSON.stringify(embedding),
        model: "ollama-fallback",
      },
    })
  } catch (error) {
    console.error(`Error upserting embedding for entry ${entryId}:`, error)
    // Don't throw - embedding generation is non-critical
  }
}

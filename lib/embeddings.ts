/**
 * Utility functions for embeddings and similarity calculations
 */

const EMBEDDING_DIMENSION = 384 // Standard dimension for many embedding models

/**
 * Generate a deterministic hash-based embedding as a placeholder
 * This ensures the system works even without AI
 */
export function generateHashBasedEmbedding(text: string): number[] {
  // Simple hash function
  let hash = 0
  const normalized = text.toLowerCase().trim()
  
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i)
    hash = ((hash << 5) - hash) + char
    hash = hash & hash // Convert to 32-bit integer
  }

  // Generate deterministic vector based on hash
  const embedding: number[] = []
  const seed = Math.abs(hash)
  
  for (let i = 0; i < EMBEDDING_DIMENSION; i++) {
    // Use seeded random-like values
    const x = Math.sin(seed + i) * 10000
    const value = x - Math.floor(x)
    // Normalize to [-1, 1] range
    embedding.push((value - 0.5) * 2)
  }

  // Normalize the vector
  return normalizeVector(embedding)
}

/**
 * Normalize a vector to unit length
 */
export function normalizeVector(vector: number[]): number[] {
  const magnitude = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0))
  if (magnitude === 0) {
    return vector
  }
  return vector.map((val) => val / magnitude)
}

/**
 * Calculate cosine similarity between two vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) {
    return 0
  }

  let dotProduct = 0
  let normA = 0
  let normB = 0

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i]
    normA += a[i] * a[i]
    normB += b[i] * b[i]
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB)
  if (denominator === 0) {
    return 0
  }

  return dotProduct / denominator
}


"use server"

import { getAISettings } from "@/app/actions/settings"
import { weeklySummarySchema, type WeeklySummary } from "@/lib/weekly-summary-schema"
import { extractWhatMatteredHighlight } from "@/lib/utils"

/**
 * Daily reflection entry content for summary generation
 */
export interface DailyReflectionContent {
  content: string | null
  reviewedDayKey: string | null
}

/**
 * Generate weekly summary using AI or fallback
 * @param reflections - Array of daily reflection entries
 * @param weekKey - ISO week key (e.g., "2025-W52")
 * @param dateRange - Start and end dayKeys for the week
 * @returns Generated weekly summary
 */
export async function generateWeeklySummary(
  reflections: DailyReflectionContent[],
  weekKey: string,
  dateRange: { startDayKey: string; endDayKey: string }
): Promise<WeeklySummary> {
  // Check if AI is enabled and available
  const settings = await getAISettings()
  const useAI = settings.enabled && (await isOllamaReachable(settings.baseUrl))

  if (useAI) {
    try {
      return await generateWithAI(reflections, weekKey, dateRange, settings)
    } catch (error) {
      console.warn("AI generation failed, falling back to deterministic:", error)
      // Fall through to fallback
    }
  }

  // Use deterministic fallback
  return generateFallback(reflections, weekKey, dateRange)
}

/**
 * Check if Ollama is reachable
 */
async function isOllamaReachable(baseUrl: string): Promise<boolean> {
  try {
    const response = await fetch(`${baseUrl}/api/tags`, {
      method: "GET",
      signal: AbortSignal.timeout(5000), // 5 second timeout
    })
    return response.ok
  } catch {
    return false
  }
}

/**
 * Generate weekly summary using Ollama AI
 */
async function generateWithAI(
  reflections: DailyReflectionContent[],
  weekKey: string,
  dateRange: { startDayKey: string; endDayKey: string },
  settings: { baseUrl: string; model: string }
): Promise<WeeklySummary> {
  // Build prompt
  const prompt = buildSummaryPrompt(reflections, weekKey, dateRange)

  // Call Ollama API
  const response = await fetch(`${settings.baseUrl}/api/generate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: settings.model,
      prompt,
      stream: false,
      options: {
        temperature: 0.7,
      },
    }),
    signal: AbortSignal.timeout(60000), // 60 second timeout
  })

  if (!response.ok) {
    throw new Error(`Ollama API returned ${response.status}`)
  }

  const data = await response.json()
  const aiResponse = data.response || ""

  // Parse AI response (expecting JSON)
  let aiResult: Partial<WeeklySummary>
  try {
    // Try to extract JSON from response
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      aiResult = JSON.parse(jsonMatch[0])
    } else {
      throw new Error("No JSON found in AI response")
    }
  } catch (parseError) {
    // If parsing fails, throw to use fallback
    throw new Error("Failed to parse AI response as JSON")
  }

  // Validate and normalize the result
  const summary: WeeklySummary = {
    summary: normalizeArray(aiResult.summary, 6, 10) || [],
    recurringUnresolved: normalizeArray(aiResult.recurringUnresolved, 0, 10) || [],
    themes: normalizeArray(aiResult.themes, 3, 6) || [],
    wins: normalizeArray(aiResult.wins, 3, 6) || [],
    generatedAt: new Date().toISOString(),
    generatedBy: "ai",
  }

  // Validate with schema
  return weeklySummarySchema.parse(summary)
}

/**
 * Build prompt for AI summary generation
 */
function buildSummaryPrompt(
  reflections: DailyReflectionContent[],
  weekKey: string,
  dateRange: { startDayKey: string; endDayKey: string }
): string {
  const reflectionTexts = reflections
    .map((r, idx) => {
      if (!r.content) return null
      const dayLabel = r.reviewedDayKey || `Day ${idx + 1}`
      return `## ${dayLabel}\n\n${r.content}`
    })
    .filter(Boolean)
    .join("\n\n---\n\n")

  return `You are analyzing a week of daily reflections (${weekKey}, ${dateRange.startDayKey} to ${dateRange.endDayKey}).

Generate a weekly summary in JSON format with the following structure:
{
  "summary": ["bullet point 1", "bullet point 2", ...], // 6-10 key insights from the week
  "recurringUnresolved": ["item 1", "item 2", ...], // Up to 10 recurring unresolved items (deduplicated)
  "themes": ["theme1", "theme2", ...], // 3-6 short theme labels (1-3 words each)
  "wins": ["win 1", "win 2", ...] // 3-6 key wins or accomplishments
}

Daily Reflections:
${reflectionTexts}

Return only valid JSON, no markdown formatting or explanation.`
}

/**
 * Generate weekly summary using deterministic fallback
 */
function generateFallback(
  reflections: DailyReflectionContent[],
  weekKey: string,
  dateRange: { startDayKey: string; endDayKey: string }
): WeeklySummary {
  // Extract "What's Unresolved" sections
  const unresolvedItems = extractUnresolvedItems(reflections)
  const recurringUnresolved = dedupeAndRank(unresolvedItems, 10)

  // Extract "What Mattered" first sentences as wins
  const wins = extractWins(reflections, 6)

  // Extract themes from frequent keywords
  const themes = extractThemes(reflections, 6)

  // Generate summary bullets from key patterns
  const summary = generateSummaryBullets(reflections, recurringUnresolved, wins, themes)

  return {
    summary: summary.slice(0, 10), // Ensure max 10
    recurringUnresolved: recurringUnresolved.slice(0, 10),
    themes: themes.slice(0, 6),
    wins: wins.slice(0, 6),
    generatedAt: new Date().toISOString(),
    generatedBy: "fallback",
  }
}

/**
 * Extract unresolved items from reflections
 */
function extractUnresolvedItems(reflections: DailyReflectionContent[]): string[] {
  const items: string[] = []

  for (const reflection of reflections) {
    if (!reflection.content) continue

    // Find "What's Unresolved" section
    const unresolvedMatch = reflection.content.match(
      /##\s*What'?s?\s+Unresolved\s*\n\n([\s\S]+?)(?=\n##|$)/
    )

    if (!unresolvedMatch || !unresolvedMatch[1]) continue

    const unresolvedText = unresolvedMatch[1].trim()
    if (!unresolvedText) continue

    // Split into bullets (handle various formats)
    const lines = unresolvedText.split(/\n+/)
    for (const line of lines) {
      // Remove markdown bullets, numbered lists, hyphens
      const cleaned = line
        .replace(/^[-*•]\s+/, "")
        .replace(/^\d+[.)]\s+/, "")
        .replace(/^-\s+/, "")
        .trim()

      if (cleaned.length > 3 && cleaned.length < 200) {
        items.push(cleaned)
      }
    }
  }

  return items
}

/**
 * Deduplicate and rank items by frequency
 */
function dedupeAndRank(items: string[], maxItems: number): string[] {
  // Normalize items for comparison
  const normalized = items.map((item) => normalizeText(item))
  const counts = new Map<string, { original: string; count: number }>()

  for (let i = 0; i < items.length; i++) {
    const norm = normalized[i]
    const existing = counts.get(norm)
    if (existing) {
      existing.count++
    } else {
      counts.set(norm, { original: items[i], count: 1 })
    }
  }

  // Sort by frequency (descending), then alphabetically
  const ranked = Array.from(counts.values()).sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count
    return a.original.localeCompare(b.original)
  })

  return ranked.slice(0, maxItems).map((item) => item.original)
}

/**
 * Extract wins from "What Mattered" sections
 */
function extractWins(reflections: DailyReflectionContent[], maxWins: number): string[] {
  const wins: string[] = []

  for (const reflection of reflections) {
    if (!reflection.content) continue

    const highlight = extractWhatMatteredHighlight(reflection.content)
    if (highlight && highlight.length > 10 && highlight.length < 200) {
      wins.push(highlight)
    }
  }

  // Remove duplicates and limit
  const unique = Array.from(new Set(wins.map((w) => normalizeText(w))))
  return unique.slice(0, maxWins).map((norm) => {
    // Find original with this normalized version
    return wins.find((w) => normalizeText(w) === norm) || norm
  })
}

/**
 * Extract themes from frequent keywords and patterns
 */
function extractThemes(reflections: DailyReflectionContent[], maxThemes: number): string[] {
  // Extract all text
  const allText = reflections
    .map((r) => r.content || "")
    .join(" ")
    .toLowerCase()

  // Common theme keywords (can be extended)
  const themeKeywords = [
    "work",
    "health",
    "relationships",
    "learning",
    "creativity",
    "productivity",
    "wellness",
    "growth",
    "challenges",
    "goals",
    "family",
    "friends",
    "projects",
    "reflection",
    "improvement",
    "balance",
    "energy",
    "focus",
  ]

  // Count keyword frequency
  const keywordCounts = new Map<string, number>()
  for (const keyword of themeKeywords) {
    const regex = new RegExp(`\\b${keyword}\\w*\\b`, "gi")
    const matches = allText.match(regex)
    if (matches) {
      keywordCounts.set(keyword, matches.length)
    }
  }

  // Sort by frequency
  const ranked = Array.from(keywordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxThemes)
    .map(([keyword]) => keyword.charAt(0).toUpperCase() + keyword.slice(1))

  // If we don't have enough, add generic themes
  if (ranked.length < 3) {
    ranked.push("Reflection", "Growth", "Progress")
  }

  return ranked.slice(0, maxThemes)
}

/**
 * Generate summary bullets from patterns
 */
function generateSummaryBullets(
  reflections: DailyReflectionContent[],
  recurringUnresolved: string[],
  wins: string[],
  themes: string[]
): string[] {
  const bullets: string[] = []

  // Count reflections
  const reflectionCount = reflections.filter((r) => r.content).length
  if (reflectionCount > 0) {
    bullets.push(`${reflectionCount} daily reflection${reflectionCount > 1 ? "s" : ""} completed this week`)
  }

  // Top themes
  if (themes.length > 0) {
    bullets.push(`Key themes: ${themes.slice(0, 3).join(", ")}`)
  }

  // Wins summary
  if (wins.length > 0) {
    bullets.push(`${wins.length} notable win${wins.length > 1 ? "s" : ""} identified`)
  }

  // Unresolved items
  if (recurringUnresolved.length > 0) {
    bullets.push(`${recurringUnresolved.length} recurring unresolved item${recurringUnresolved.length > 1 ? "s" : ""} tracked`)
  }

  // Add more generic insights
  if (bullets.length < 6) {
    bullets.push("Week included regular reflection practice")
    bullets.push("Patterns and themes emerged across daily entries")
    if (recurringUnresolved.length > 0) {
      bullets.push("Opportunities for resolution identified")
    }
  }

  return bullets.slice(0, 10)
}

/**
 * Normalize text for comparison (lowercase, trim, remove punctuation)
 */
function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
}

/**
 * Normalize array from AI response
 */
function normalizeArray(arr: unknown, min: number, max: number): string[] | null {
  if (!Array.isArray(arr)) return null

  const strings = arr
    .map((item) => {
      if (typeof item === "string") return item.trim()
      if (typeof item === "number" || typeof item === "boolean") return String(item)
      return null
    })
    .filter((item): item is string => item !== null && item.length > 0)

  if (strings.length < min) return null

  return strings.slice(0, max)
}


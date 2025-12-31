import { z } from "zod"

/**
 * Zod schema for weekly summary structure
 * Stored in rawMeta.weeklySummary on WEEKLY_REFLECTION entries
 */
export const weeklySummarySchema = z.object({
  summary: z.array(z.string()).min(6).max(10), // 6-10 bullet lines
  recurringUnresolved: z.array(z.string()).max(10), // Up to 10 items, deduped
  themes: z.array(z.string()).min(3).max(6), // 3-6 short labels
  wins: z.array(z.string()).min(3).max(6), // 3-6 bullet lines
  generatedAt: z.string(), // ISO timestamp
  generatedBy: z.enum(["ai", "fallback"]), // How it was generated
})

export type WeeklySummary = z.infer<typeof weeklySummarySchema>


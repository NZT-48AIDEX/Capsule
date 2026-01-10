import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Get dayKey (YYYY-MM-DD) from a Date in local time
 * This matches the format used throughout the app
 */
export function getDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Get today's dayKey in local time
 */
export function getTodayDayKey(): string {
  return getDayKey(new Date())
}

/**
 * Get yesterday's dayKey in local time
 */
export function getYesterdayDayKey(): string {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return getDayKey(yesterday)
}

/**
 * Get ISO week key (YYYY-W##) from a Date in local time
 * ISO week: Monday is the first day of the week, week 1 contains Jan 4
 * Uses ISO 8601 week numbering standard
 */
export function getWeekKey(date: Date): string {
  // Create a copy to avoid mutating the original
  const d = new Date(date)
  
  // Get the day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
  const dayOfWeek = d.getDay()
  
  // Adjust to Monday (ISO week starts on Monday)
  // If Sunday (0), go back 6 days; otherwise go back (dayOfWeek - 1) days
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const monday = new Date(d)
  monday.setDate(d.getDate() - daysToMonday)
  
  // Find the Thursday of the same week (ISO week year is based on Thursday)
  const thursday = new Date(monday)
  thursday.setDate(monday.getDate() + 3)
  
  // Get the year of the Thursday (ISO week year)
  const year = thursday.getFullYear()
  
  // Calculate week number
  // Week 1 is the week containing Jan 4
  const jan4 = new Date(year, 0, 4)
  const jan4Day = jan4.getDay() || 7 // Convert Sunday (0) to 7
  const jan4Monday = new Date(jan4)
  jan4Monday.setDate(4 - jan4Day + 1) // Monday of week containing Jan 4
  
  // Calculate days from Jan 4 Monday to our Thursday
  const daysDiff = Math.floor((thursday.getTime() - jan4Monday.getTime()) / (1000 * 60 * 60 * 24))
  const weekNum = Math.floor(daysDiff / 7) + 1
  
  return `${year}-W${String(weekNum).padStart(2, "0")}`
}

/**
 * Get current week's weekKey in local time
 */
export function getCurrentWeekKey(): string {
  return getWeekKey(new Date())
}

/**
 * Get previous week's weekKey in local time
 */
export function getPreviousWeekKey(): string {
  const today = new Date()
  const lastWeek = new Date(today)
  lastWeek.setDate(today.getDate() - 7)
  return getWeekKey(lastWeek)
}

/**
 * Get the start and end dayKeys for a week (Monday-Sunday) in local time
 * @param date - Date within the week (defaults to today)
 * @returns Object with startDayKey (Monday) and endDayKey (Sunday)
 */
export function getWeekRange(date?: Date): { startDayKey: string; endDayKey: string } {
  const d = date ? new Date(date) : new Date()
  
  // Get Monday of the week
  const dayOfWeek = d.getDay()
  const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1
  const monday = new Date(d)
  monday.setDate(d.getDate() - daysToMonday)
  
  // Get Sunday of the week (6 days after Monday)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)
  
  return {
    startDayKey: getDayKey(monday),
    endDayKey: getDayKey(sunday),
  }
}

/**
 * Get the start and end dayKeys for the current week (Monday-Sunday) in local time
 */
export function getCurrentWeekRange(): { startDayKey: string; endDayKey: string } {
  return getWeekRange()
}

/**
 * Get an array of dayKeys for the last N days in local time
 * @param n - Number of days to get (defaults to 7)
 * @returns Array of dayKeys, most recent first
 */
export function getLastNDaysDayKeys(n: number = 7): string[] {
  const dayKeys: string[] = []
  const today = new Date()
  
  for (let i = 0; i < n; i++) {
    const date = new Date(today)
    date.setDate(today.getDate() - i)
    dayKeys.push(getDayKey(date))
  }
  
  return dayKeys
}

/**
 * Extract the first sentence from "What mattered?" section of a reflection
 */
export function extractWhatMatteredHighlight(content: string | null): string | null {
  if (!content) return null

  // Parse markdown content to find "What Mattered" section
  const matteredMatch = content.match(/##\s*What\s+Mattered\s*\n\n([\s\S]+?)(?=\n##|$)/)
  if (!matteredMatch || !matteredMatch[1]) {
    return null
  }

  const matteredText = matteredMatch[1].trim()
  if (!matteredText) return null

  // Extract first sentence (ending with . ! ? or newline)
  // Match: one or more non-punctuation chars, optionally followed by punctuation
  const sentenceMatch = matteredText.match(/^([^.!?\n]+[.!?])|^([^.!?\n]+)/)
  if (sentenceMatch) {
    const sentence = (sentenceMatch[1] || sentenceMatch[2] || "").trim()
    if (sentence) {
      return sentence
    }
  }

  // If no sentence ending found, return first line or first 100 chars
  const firstLine = matteredText.split('\n')[0].trim()
  if (firstLine) {
    return firstLine.length > 100 ? firstLine.substring(0, 100) + "..." : firstLine
  }

  return null
}

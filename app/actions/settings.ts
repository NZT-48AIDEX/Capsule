"use server"

import { prisma } from "@/lib/prisma"

interface AISettings {
  enabled: boolean
  model: string
  baseUrl: string
}

const DEFAULT_SETTINGS: AISettings = {
  enabled: false,
  model: "llama3.1",
  baseUrl: "http://localhost:11434",
}

const SETTINGS_KEY = "ai_config"

export async function getAISettings(): Promise<AISettings> {
  try {
    const settings = await prisma.settings.findUnique({
      where: { key: SETTINGS_KEY },
    })

    if (!settings) {
      return DEFAULT_SETTINGS
    }

    return JSON.parse(settings.value) as AISettings
  } catch (error) {
    console.error("Error fetching AI settings:", error)
    return DEFAULT_SETTINGS
  }
}

export async function updateAISettings(settings: Partial<AISettings>) {
  try {
    const current = await getAISettings()
    const updated = { ...current, ...settings }

    await prisma.settings.upsert({
      where: { key: SETTINGS_KEY },
      update: {
        value: JSON.stringify(updated),
      },
      create: {
        key: SETTINGS_KEY,
        value: JSON.stringify(updated),
      },
    })

    return { success: true, settings: updated }
  } catch (error) {
    console.error("Error updating AI settings:", error)
    return { success: false, error: "Failed to update settings" }
  }
}


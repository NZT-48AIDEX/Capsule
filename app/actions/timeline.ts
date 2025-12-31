"use server"

import { prisma } from "@/lib/prisma"

export async function getTimelineDays(limit?: number, beforeDayKey?: string) {
  try {
    const where: any = {}

    if (beforeDayKey) {
      where.dayKey = {
        lt: beforeDayKey,
      }
    }

    // Get unique dayKeys with entry counts
    const dayKeys = await prisma.entry.findMany({
      where,
      select: {
        dayKey: true,
      },
      distinct: ["dayKey"],
      orderBy: {
        dayKey: "desc",
      },
      take: limit || 7,
    })

    // Get entries for these dayKeys
    const dayKeyList = dayKeys.map((d) => d.dayKey)

    const entries = await prisma.entry.findMany({
      where: {
        dayKey: {
          in: dayKeyList,
        },
      },
      orderBy: [
        { dayKey: "desc" },
        { createdAt: "desc" },
      ],
      include: {
        tags: {
          include: { tag: true },
        },
        persons: {
          include: { person: true },
        },
      },
    })

    // Group entries by dayKey
    const grouped = dayKeys.reduce((acc, day) => {
      acc[day.dayKey] = entries.filter((e) => e.dayKey === day.dayKey)
      return acc
    }, {} as Record<string, typeof entries>)

    return {
      success: true,
      days: dayKeys.map((day) => ({
        dayKey: day.dayKey,
        entries: grouped[day.dayKey] || [],
      })),
      hasMore: dayKeys.length === (limit || 7),
    }
  } catch (error) {
    console.error("Error fetching timeline days:", error)
    return {
      success: false,
      days: [],
      hasMore: false,
    }
  }
}

export async function getDayEntries(dayKey: string) {
  try {
    const entries = await prisma.entry.findMany({
      where: { dayKey },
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

    return {
      success: true,
      entries,
    }
  } catch (error) {
    console.error("Error fetching day entries:", error)
    return {
      success: false,
      entries: [],
    }
  }
}

export async function getAvailableDayKeys() {
  try {
    const dayKeys = await prisma.entry.findMany({
      select: {
        dayKey: true,
      },
      distinct: ["dayKey"],
      orderBy: {
        dayKey: "desc",
      },
    })

    return {
      success: true,
      dayKeys: dayKeys.map((d) => d.dayKey),
    }
  } catch (error) {
    console.error("Error fetching available day keys:", error)
    return {
      success: false,
      dayKeys: [],
    }
  }
}


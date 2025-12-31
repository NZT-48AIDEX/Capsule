"use server"

import { prisma } from "@/lib/prisma"
import { EntryType } from "@prisma/client"
import { revalidatePath } from "next/cache"

export async function toggleTaskCompletion(entryId: string, isDone: boolean) {
  try {
    // Verify entry is a task
    const entry = await prisma.entry.findUnique({
      where: { id: entryId },
      select: { type: true },
    })

    if (!entry || entry.type !== EntryType.TASK) {
      return { success: false, error: "Entry is not a task" }
    }

    const updated = await prisma.entry.update({
      where: { id: entryId },
      data: {
        isDone,
        doneAt: isDone ? new Date() : null,
      },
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

    revalidatePath("/")
    revalidatePath("/search")
    revalidatePath("/timeline")

    return { success: true, entry: updated }
  } catch (error) {
    console.error("Error toggling task completion:", error)
    return { success: false, error: "Failed to toggle task completion" }
  }
}

export async function getOpenTasks(days = 14) {
  try {
    const today = new Date()
    const daysAgo = new Date(today)
    daysAgo.setDate(daysAgo.getDate() - days)
    const dayKeyFrom = daysAgo.toISOString().split("T")[0]

    const tasks = await prisma.entry.findMany({
      where: {
        type: EntryType.TASK,
        isDone: false,
        dayKey: {
          gte: dayKeyFrom,
        },
      },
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

    return { success: true, tasks }
  } catch (error) {
    console.error("Error fetching open tasks:", error)
    return { success: false, tasks: [] }
  }
}


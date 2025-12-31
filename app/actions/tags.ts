"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const tagSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().optional(),
})

export async function getAllTags() {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: { name: "asc" },
    })
    return { success: true, tags }
  } catch (error) {
    console.error("Error fetching tags:", error)
    return { success: false, tags: [] }
  }
}

export async function createTag(data: z.infer<typeof tagSchema>) {
  try {
    const validated = tagSchema.parse(data)

    // Check if tag already exists
    const existing = await prisma.tag.findUnique({
      where: { name: validated.name },
    })

    if (existing) {
      return { success: true, tag: existing }
    }

    const tag = await prisma.tag.create({
      data: {
        name: validated.name,
        color: validated.color || null,
      },
    })

    revalidatePath("/capture")
    return { success: true, tag }
  } catch (error) {
    console.error("Error creating tag:", error)
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues }
    }
    return { success: false, error: "Failed to create tag" }
  }
}


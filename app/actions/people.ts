"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const personSchema = z.object({
  name: z.string().min(1).max(100),
  notes: z.string().optional(),
})

export async function getAllPeople() {
  try {
    const people = await prisma.person.findMany({
      orderBy: { name: "asc" },
    })
    return { success: true, people }
  } catch (error) {
    console.error("Error fetching people:", error)
    return { success: false, people: [] }
  }
}

export async function createPerson(data: z.infer<typeof personSchema>) {
  try {
    const validated = personSchema.parse(data)

    // Check if person already exists
    const existing = await prisma.person.findUnique({
      where: { name: validated.name },
    })

    if (existing) {
      return { success: true, person: existing }
    }

    const person = await prisma.person.create({
      data: {
        name: validated.name,
        notes: validated.notes || null,
      },
    })

    revalidatePath("/capture")
    return { success: true, person }
  } catch (error) {
    console.error("Error creating person:", error)
    if (error instanceof z.ZodError) {
      return { success: false, error: error.issues }
    }
    return { success: false, error: "Failed to create person" }
  }
}


import { PrismaClient, EntryType } from "@prisma/client"

const prisma = new PrismaClient()

async function main() {
  console.log("🌱 Starting seed...")

  // Create tags
  const tagNames = [
    { name: "Work", color: "#2563eb" },
    { name: "Health", color: "#16a34a" },
    { name: "Family", color: "#db2777" },
    { name: "Finance", color: "#ca8a04" },
    { name: "Learning", color: "#7c3aed" },
    { name: "Other", color: null },
  ]

  const tags = await Promise.all(
    tagNames.map((t) =>
      prisma.tag.upsert({
        where: { name: t.name },
        update: { color: t.color },
        create: { name: t.name, color: t.color },
      })
    )
  )
  console.log(`✅ Ensured ${tags.length} tags`)

  // Create people
  const peopleNames = ["Alex", "Sam", "Jordan"]
  const people = await Promise.all(
    peopleNames.map((name) =>
      prisma.person.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    )
  )
  console.log(`✅ Ensured ${people.length} people`)

  // Create projects
  const projects = await Promise.all(
    ["Capsule", "Health Reset", "QLTY"].map((name) =>
      prisma.project.upsert({
        where: { name },
        update: {},
        create: { name },
      })
    )
  )
  console.log(`✅ Ensured ${projects.length} projects`)

  // Create entries
  const today = new Date()
  const getDayKey = (date: Date) => date.toISOString().split("T")[0]
  
  const entriesToCreate = Array.from({ length: 20 }).map((_, i) => {
    const entryDate = new Date(today.getTime() - i * 24 * 60 * 60 * 1000)
    return {
      id: `seed-${i + 1}`,
      type: i % 2 === 0 ? EntryType.NOTE : EntryType.REFLECTION,
      title: `Seed Entry ${i + 1}`,
      content: `This is a seeded entry (#${i + 1}).`,
      dayKey: getDayKey(entryDate),
      createdAt: new Date(Date.now() - i * 60_000),
    }
  })

  // Use upsert so re-running seed is safe
  const created = await Promise.all(
    entriesToCreate.map((e) =>
      prisma.entry.upsert({
        where: { id: e.id },
        update: { title: e.title, content: e.content },
        create: e,
      })
    )
  )

  console.log(`✅ Ensured ${created.length} entries`)
  console.log("🌱 Seed completed!")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

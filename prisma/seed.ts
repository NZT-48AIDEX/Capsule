import { PrismaClient, EntryType } from "@prisma/client"
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"

// Detect database type from DATABASE_URL
const dbUrl = process.env.DATABASE_URL || "file:./dev.db"
const isSqlite = dbUrl.startsWith("file:")

// For SQLite, use better-sqlite3 adapter
// For Postgres, use standard PrismaClient
const prisma = isSqlite
  ? new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: dbUrl }) })
  : new PrismaClient()

function getDayKey(date: Date): string {
  return date.toISOString().split("T")[0]
}

async function main() {
  console.log("🌱 Starting seed...")

  // Clear existing data (ignore errors if tables don't exist)
  try {
    await prisma.reviewState.deleteMany()
    await prisma.weeklyLink.deleteMany()
    await prisma.reflectionLink.deleteMany()
    await prisma.entryTag.deleteMany()
    await prisma.entryPerson.deleteMany()
    await prisma.embedding.deleteMany()
    await prisma.entry.deleteMany()
    await prisma.tag.deleteMany()
    await prisma.person.deleteMany()
    await prisma.project.deleteMany()
  } catch {
    // Tables might not exist yet, that's okay
    console.log("Note: Some tables may not exist yet, continuing...")
  }

  // Create tags
  const tags = await Promise.all([
    prisma.tag.create({ data: { name: "work", color: "#3b82f6" } }),
    prisma.tag.create({ data: { name: "personal", color: "#10b981" } }),
    prisma.tag.create({ data: { name: "ideas", color: "#f59e0b" } }),
    prisma.tag.create({ data: { name: "reading", color: "#8b5cf6" } }),
    prisma.tag.create({ data: { name: "meeting", color: "#ef4444" } }),
    prisma.tag.create({ data: { name: "project", color: "#06b6d4" } }),
  ])

  // Create people
  const people = await Promise.all([
    prisma.person.create({ data: { name: "Alice", notes: "Team lead" } }),
    prisma.person.create({ data: { name: "Bob", notes: "Designer" } }),
    prisma.person.create({ data: { name: "Charlie", notes: "Developer" } }),
  ])

  // Create projects
  const projects = await Promise.all([
    prisma.project.create({
      data: {
        name: "Capsule",
        color: "#3b82f6",
        description: "Personal knowledge management system",
      },
    }),
    prisma.project.create({
      data: {
        name: "QLTY",
        color: "#10b981",
        description: "Quality assurance platform",
      },
    }),
    prisma.project.create({
      data: {
        name: "Personal",
        color: "#f59e0b",
        description: "Personal projects and hobbies",
      },
    }),
  ])

  // Create entries across different days
  const today = new Date()
  const entries = []

  // Today's entries
  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Morning thoughts",
        content: "Had a great idea about improving the user experience. Need to follow up on this.",
        dayKey: getDayKey(today),
        mood: "energetic",
        energy: 8,
        sourceApp: "Capsule",
        rawMeta: JSON.stringify({ location: "home", device: "laptop" }),
        projectId: projects[0].id, // Capsule
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.LINK,
        title: "Interesting article about AI",
        url: "https://example.com/ai-article",
        dayKey: getDayKey(today),
        energy: 6,
        sourceApp: "Browser",
        rawMeta: JSON.stringify({ domain: "example.com" }),
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.TASK,
        title: "Review design mockups",
        content: "Need to review the new design mockups by end of week",
        dayKey: getDayKey(today),
        energy: 5,
        sourceApp: "Capsule",
        projectId: projects[1].id, // QLTY
      },
    })
  )

  // Yesterday's entries
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Meeting notes",
        content: "Discussed Q4 goals with the team. Focus on user engagement metrics.",
        dayKey: getDayKey(yesterday),
        mood: "focused",
        energy: 7,
        sourceApp: "Capsule",
        rawMeta: JSON.stringify({ meetingType: "team", duration: 60 }),
        projectId: projects[1].id, // QLTY
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.LINK,
        title: "Design inspiration",
        url: "https://dribbble.com/inspiration",
        dayKey: getDayKey(yesterday),
        energy: 4,
        sourceApp: "Browser",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.SCREENSHOT,
        title: "UI mockup",
        content: "Screenshot of the new dashboard design",
        dayKey: getDayKey(yesterday),
        sourceApp: "Screenshot",
        rawMeta: JSON.stringify({ width: 1920, height: 1080 }),
      },
    })
  )

  // 2 days ago
  const twoDaysAgo = new Date(today)
  twoDaysAgo.setDate(twoDaysAgo.getDate() - 2)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Book notes",
        content: "Chapter 3: The importance of user feedback loops in product development.",
        dayKey: getDayKey(twoDaysAgo),
        mood: "contemplative",
        energy: 6,
        sourceApp: "Capsule",
        projectId: projects[2].id, // Personal
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.VOICE,
        title: "Voice memo",
        content: "Transcription of voice memo about project ideas",
        dayKey: getDayKey(twoDaysAgo),
        energy: 5,
        sourceApp: "Voice Recorder",
        rawMeta: JSON.stringify({ duration: 120, format: "mp3" }),
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.TASK,
        title: "Follow up with Alice",
        content: "Discuss the new feature proposal",
        dayKey: getDayKey(twoDaysAgo),
        energy: 7,
        sourceApp: "Capsule",
        projectId: projects[0].id, // Capsule
      },
    })
  )

  // 3 days ago
  const threeDaysAgo = new Date(today)
  threeDaysAgo.setDate(threeDaysAgo.getDate() - 3)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.LINK,
        title: "Tech blog post",
        url: "https://techblog.com/nextjs-tips",
        dayKey: getDayKey(threeDaysAgo),
        energy: 6,
        sourceApp: "Browser",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Random idea",
        content: "What if we could automate the onboarding process?",
        dayKey: getDayKey(threeDaysAgo),
        mood: "creative",
        energy: 8,
        sourceApp: "Capsule",
        projectId: projects[1].id, // QLTY
      },
    })
  )

  // 4 days ago
  const fourDaysAgo = new Date(today)
  fourDaysAgo.setDate(fourDaysAgo.getDate() - 4)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.SCREENSHOT,
        title: "Error screenshot",
        content: "Screenshot of error message for debugging",
        dayKey: getDayKey(fourDaysAgo),
        sourceApp: "Screenshot",
        rawMeta: JSON.stringify({ errorCode: "ERR_001" }),
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Weekly reflection",
        content: "This week was productive. Made good progress on the main project.",
        dayKey: getDayKey(fourDaysAgo),
        mood: "satisfied",
        energy: 7,
        sourceApp: "Capsule",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.TASK,
        title: "Update documentation",
        content: "Need to update the API documentation",
        dayKey: getDayKey(fourDaysAgo),
        energy: 4,
        sourceApp: "Capsule",
      },
    })
  )

  // 5 days ago
  const fiveDaysAgo = new Date(today)
  fiveDaysAgo.setDate(fiveDaysAgo.getDate() - 5)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.LINK,
        title: "Research paper",
        url: "https://arxiv.org/paper",
        dayKey: getDayKey(fiveDaysAgo),
        energy: 5,
        sourceApp: "Browser",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Code snippet",
        content: "const result = await fetch('/api/data');",
        dayKey: getDayKey(fiveDaysAgo),
        mood: "focused",
        energy: 6,
        sourceApp: "Code Editor",
        rawMeta: JSON.stringify({ language: "typescript" }),
      },
    })
  )

  // 6 days ago
  const sixDaysAgo = new Date(today)
  sixDaysAgo.setDate(sixDaysAgo.getDate() - 6)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.VOICE,
        title: "Quick voice note",
        content: "Remember to check the analytics dashboard",
        dayKey: getDayKey(sixDaysAgo),
        energy: 5,
        sourceApp: "Voice Recorder",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Meeting with Bob",
        content: "Discussed design system updates",
        dayKey: getDayKey(sixDaysAgo),
        mood: "collaborative",
        energy: 7,
        sourceApp: "Capsule",
      },
    })
  )

  // 7 days ago
  const sevenDaysAgo = new Date(today)
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.TASK,
        title: "Plan sprint",
        content: "Plan the next sprint with the team",
        dayKey: getDayKey(sevenDaysAgo),
        energy: 6,
        sourceApp: "Capsule",
      },
    })
  )

  entries.push(
    await prisma.entry.create({
      data: {
        type: EntryType.LINK,
        title: "Tool recommendation",
        url: "https://tool.com/recommendation",
        dayKey: getDayKey(sevenDaysAgo),
        energy: 5,
        sourceApp: "Browser",
      },
    })
  )

  // Add tags to entries
  await prisma.entryTag.createMany({
    data: [
      { entryId: entries[0].id, tagId: tags[0].id }, // work
      { entryId: entries[0].id, tagId: tags[2].id }, // ideas
      { entryId: entries[1].id, tagId: tags[3].id }, // reading
      { entryId: entries[2].id, tagId: tags[0].id }, // work
      { entryId: entries[2].id, tagId: tags[5].id }, // project
      { entryId: entries[3].id, tagId: tags[4].id }, // meeting
      { entryId: entries[3].id, tagId: tags[0].id }, // work
      { entryId: entries[4].id, tagId: tags[1].id }, // personal
      { entryId: entries[6].id, tagId: tags[3].id }, // reading
      { entryId: entries[8].id, tagId: tags[0].id }, // work
      { entryId: entries[10].id, tagId: tags[2].id }, // ideas
      { entryId: entries[13].id, tagId: tags[0].id }, // work
      { entryId: entries[15].id, tagId: tags[3].id }, // reading
      { entryId: entries[17].id, tagId: tags[0].id }, // work
      { entryId: entries[18].id, tagId: tags[4].id }, // meeting
      { entryId: entries[19].id, tagId: tags[0].id }, // work
    ],
  })

  // Add people to entries
  await prisma.entryPerson.createMany({
    data: [
      { entryId: entries[3].id, personId: people[0].id }, // Alice
      { entryId: entries[8].id, personId: people[0].id }, // Alice
      { entryId: entries[4].id, personId: people[1].id }, // Bob
      { entryId: entries[18].id, personId: people[1].id }, // Bob
      { entryId: entries[15].id, personId: people[2].id }, // Charlie
    ],
  })

  console.log(`✅ Created ${entries.length} entries`)
  console.log(`✅ Created ${tags.length} tags`)
  console.log(`✅ Created ${people.length} people`)
  console.log(`✅ Created ${projects.length} projects`)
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


import { PrismaClient, EntryType } from "@prisma/client"
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"
import { saveDailyReflection, getLinkedEntries, getReflectionsMentioningEntry } from "../app/actions/daily-review"
import { getTodayDayKey, getYesterdayDayKey } from "../lib/utils"

const dbUrl = process.env.DATABASE_URL || "file:./dev.db"
const adapter = new PrismaBetterSqlite3({ url: dbUrl })
const prisma = new PrismaClient({ adapter })

async function main() {
  console.log("🧪 Starting Daily Review tests...\n")

  try {
    // Test 1: Create a reflection with linked entries
    console.log("Test 1: Creating a reflection with linked entries...")
    
    // Create some test entries to link
    const testEntry1 = await prisma.entry.create({
      data: {
        type: EntryType.NOTE,
        title: "Test Entry 1",
        content: "This is a test entry for reflection linking",
        dayKey: getYesterdayDayKey(),
        sourceApp: "Test",
      },
    })

    const testEntry2 = await prisma.entry.create({
      data: {
        type: EntryType.TASK,
        title: "Test Task",
        content: "This is a test task",
        dayKey: getYesterdayDayKey(),
        sourceApp: "Test",
      },
    })

    console.log(`  ✓ Created test entries: ${testEntry1.id}, ${testEntry2.id}`)

    // Create a reflection
    const reflectionResult = await saveDailyReflection({
      dayKey: getYesterdayDayKey(),
      mattered: "Test: What mattered today",
      unresolved: "Test: What's unresolved",
      next: "Test: What's next",
      linkedEntryIds: [testEntry1.id, testEntry2.id],
      convertToTasks: false,
    })

    if (!reflectionResult.success) {
      throw new Error(`Failed to create reflection: ${JSON.stringify(reflectionResult.error)}`)
    }

    console.log(`  ✓ Created reflection: ${reflectionResult.reflectionId}`)

    // Test 2: Verify ReflectionLinks were created
    console.log("\nTest 2: Verifying ReflectionLinks were created...")
    
    const linkedEntriesResult = await getLinkedEntries(reflectionResult.reflectionId!)
    if (!linkedEntriesResult.success) {
      throw new Error("Failed to fetch linked entries")
    }

    if (linkedEntriesResult.entries.length !== 2) {
      throw new Error(
        `Expected 2 linked entries, got ${linkedEntriesResult.entries.length}`
      )
    }

    const linkedIds = linkedEntriesResult.entries.map((e) => e.id).sort()
    const expectedIds = [testEntry1.id, testEntry2.id].sort()
    
    if (JSON.stringify(linkedIds) !== JSON.stringify(expectedIds)) {
      throw new Error(
        `Linked entry IDs don't match. Expected: ${expectedIds}, Got: ${linkedIds}`
      )
    }

    console.log(`  ✓ Found ${linkedEntriesResult.entries.length} linked entries`)
    console.log(`  ✓ Linked entries match expected IDs`)

    // Test 3: Verify "mentioned in reflections" query works
    console.log("\nTest 3: Verifying 'mentioned in reflections' query...")
    
    const reflectionsResult1 = await getReflectionsMentioningEntry(testEntry1.id)
    if (!reflectionsResult1.success) {
      throw new Error("Failed to fetch reflections mentioning entry")
    }

    if (reflectionsResult1.reflections.length !== 1) {
      throw new Error(
        `Expected 1 reflection mentioning entry, got ${reflectionsResult1.reflections.length}`
      )
    }

    if (reflectionsResult1.reflections[0].id !== reflectionResult.reflectionId) {
      throw new Error("Reflection ID doesn't match")
    }

    console.log(`  ✓ Entry 1 is mentioned in ${reflectionsResult1.reflections.length} reflection(s)`)

    const reflectionsResult2 = await getReflectionsMentioningEntry(testEntry2.id)
    if (!reflectionsResult2.success) {
      throw new Error("Failed to fetch reflections mentioning entry")
    }

    if (reflectionsResult2.reflections.length !== 1) {
      throw new Error(
        `Expected 1 reflection mentioning entry, got ${reflectionsResult2.reflections.length}`
      )
    }

    console.log(`  ✓ Entry 2 is mentioned in ${reflectionsResult2.reflections.length} reflection(s)`)

    // Test 4: Test duplicate prevention (update existing)
    console.log("\nTest 4: Testing duplicate prevention (update existing)...")
    
    const updateResult = await saveDailyReflection({
      dayKey: getYesterdayDayKey(),
      mattered: "Updated: What mattered today",
      unresolved: "Updated: What's unresolved",
      next: "Updated: What's next",
      linkedEntryIds: [testEntry1.id], // Only link one entry now
      convertToTasks: false,
    })

    if (!updateResult.success) {
      throw new Error(`Failed to update reflection: ${JSON.stringify(updateResult.error)}`)
    }

    if (updateResult.reflectionId !== reflectionResult.reflectionId) {
      throw new Error(
        `Expected reflection to be updated, but got new ID. Original: ${reflectionResult.reflectionId}, New: ${updateResult.reflectionId}`
      )
    }

    if (!updateResult.updated) {
      throw new Error("Expected 'updated' flag to be true")
    }

    console.log(`  ✓ Reflection was updated instead of creating duplicate`)
    console.log(`  ✓ Updated reflection ID matches original: ${updateResult.reflectionId}`)

    // Verify links were updated
    const updatedLinksResult = await getLinkedEntries(updateResult.reflectionId!)
    if (!updatedLinksResult.success) {
      throw new Error("Failed to fetch updated linked entries")
    }

    if (updatedLinksResult.entries.length !== 1) {
      throw new Error(
        `Expected 1 linked entry after update, got ${updatedLinksResult.entries.length}`
      )
    }

    if (updatedLinksResult.entries[0].id !== testEntry1.id) {
      throw new Error("Linked entry ID doesn't match after update")
    }

    console.log(`  ✓ ReflectionLinks were updated correctly (now has 1 link)`)

    // Cleanup test data
    console.log("\n🧹 Cleaning up test data...")
    await prisma.reflectionLink.deleteMany({
      where: {
        reflectionId: reflectionResult.reflectionId!,
      },
    })
    await prisma.entry.deleteMany({
      where: {
        id: {
          in: [reflectionResult.reflectionId!, testEntry1.id, testEntry2.id],
        },
      },
    })
    console.log("  ✓ Test data cleaned up")

    console.log("\n✅ All tests passed!")
  } catch (error) {
    console.error("\n❌ Test failed:", error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()


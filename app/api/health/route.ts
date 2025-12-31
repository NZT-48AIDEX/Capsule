import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET() {
  try {
    // Test database connectivity
    await prisma.$connect()

    // Get counts
    const [entries, tags, people, embeddings] = await Promise.all([
      prisma.entry.count(),
      prisma.tag.count(),
      prisma.person.count(),
      prisma.embedding.count(),
    ])

    return NextResponse.json({
      status: "healthy",
      database: "connected",
      counts: {
        entries,
        tags,
        people,
        embeddings,
      },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Health check failed:", error)
    return NextResponse.json(
      {
        status: "unhealthy",
        database: "disconnected",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    )
  }
}


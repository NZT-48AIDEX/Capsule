import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    // Simple database connectivity check
    await prisma.$queryRaw`SELECT 1`
    return NextResponse.json({ status: "ok", database: "connected" })
  } catch (error) {
    console.error("Health check failed:", error)
    return NextResponse.json(
      { status: "error", database: "disconnected", error: String(error) },
      { status: 503 }
    )
  }
}

import { NextResponse } from "next/server"
import { getAISettings } from "@/app/actions/settings"

export async function GET() {
  try {
    const settings = await getAISettings()

    if (!settings.enabled) {
      return NextResponse.json(
        { success: false, error: "AI tagging is not enabled" },
        { status: 400 }
      )
    }

    // Try to ping Ollama by checking if it's running
    // We'll use the /api/version endpoint which is lightweight
    const response = await fetch(`${settings.baseUrl}/api/version`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(5000), // 5 second timeout
    })

    if (!response.ok) {
      throw new Error(`Ollama API returned ${response.status}`)
    }

    return NextResponse.json({
      success: true,
      message: "Connection successful",
    })
  } catch (error) {
    console.error("Ollama ping error:", error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to connect to Ollama. Make sure it's running.",
      },
      { status: 500 }
    )
  }
}


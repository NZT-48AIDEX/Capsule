import { NextResponse } from "next/server"
import { getAISettings } from "@/app/actions/settings"

interface TaggingRequest {
  entryId: string
  type: string
  title?: string | null
  content?: string | null
  url?: string | null
}

export async function POST(request: Request) {
  try {
    const body: TaggingRequest = await request.json()
    const settings = await getAISettings()

    if (!settings.enabled) {
      return NextResponse.json(
        { success: false, error: "AI tagging is not enabled" },
        { status: 400 }
      )
    }

    // Build prompt for tagging
    const prompt = buildTaggingPrompt(body)

    // Call Ollama API
    const response = await fetch(`${settings.baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: settings.model,
        prompt,
        stream: false,
        options: {
          temperature: 0.3,
        },
      }),
      signal: AbortSignal.timeout(30000), // 30 second timeout
    })

    if (!response.ok) {
      throw new Error(`Ollama API returned ${response.status}`)
    }

    const data = await response.json()
    const aiResponse = data.response || ""

    // Parse AI response (expecting JSON)
    let aiResult
    try {
      // Try to extract JSON from response
      const jsonMatch = aiResponse.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        aiResult = JSON.parse(jsonMatch[0])
      } else {
        // Fallback: create simple structure
        aiResult = {
          tags: [],
          people: [],
          summary: aiResponse.trim(),
        }
      }
    } catch (parseError) {
      // If parsing fails, create a simple structure
      aiResult = {
        tags: [],
        people: [],
        summary: aiResponse.trim(),
      }
    }

    return NextResponse.json({
      success: true,
      result: aiResult,
    })
  } catch (error) {
    console.error("Ollama tagging error:", error)
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to generate AI tags",
      },
      { status: 500 }
    )
  }
}

function buildTaggingPrompt(entry: TaggingRequest): string {
  const parts: string[] = []

  if (entry.title) {
    parts.push(`Title: ${entry.title}`)
  }
  if (entry.content) {
    parts.push(`Content: ${entry.content.substring(0, 1000)}`) // Limit content length
  }
  if (entry.url) {
    parts.push(`URL: ${entry.url}`)
  }

  const entryText = parts.join("\n\n")

  return `Analyze this ${entry.type.toLowerCase()} and suggest:
1. Relevant tags (3-5 short keywords)
2. People mentioned (if any)
3. A brief summary (1-2 sentences)

Entry:
${entryText}

Respond with a JSON object in this exact format:
{
  "tags": ["tag1", "tag2", "tag3"],
  "people": ["person1", "person2"],
  "summary": "Brief summary here"
}

Only return the JSON, no other text.`
}


"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { BookOpen, Eye } from "lucide-react"

interface ReviewButtonProps {
  hasReflection: boolean
  reflectionId?: string | null
}

export function ReviewButton({ hasReflection, reflectionId }: ReviewButtonProps) {
  const router = useRouter()

  if (hasReflection && reflectionId) {
    return (
      <Button
        variant="default"
        onClick={() => {
          // Navigate to timeline and scroll to reflection
          router.push(`/timeline`)
        }}
        className="gap-2"
      >
        <Eye className="size-4" />
        View Today's Review
      </Button>
    )
  }

  return (
    <Button
      variant="default"
      onClick={() => router.push("/review")}
      className="gap-2"
    >
      <BookOpen className="size-4" />
      Review Yesterday
    </Button>
  )
}


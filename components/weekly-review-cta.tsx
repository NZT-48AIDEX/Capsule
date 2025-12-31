"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Calendar, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface WeeklyReviewCTAProps {
  hasReflections: boolean
}

export function WeeklyReviewCTA({ hasReflections }: WeeklyReviewCTAProps) {
  const router = useRouter()

  if (!hasReflections) {
    return null
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-primary/10 p-2">
              <Calendar className="size-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Ready for your weekly review?</h3>
              <p className="text-sm text-muted-foreground">
                Synthesize your daily reflections into a weekly summary
              </p>
            </div>
          </div>
          <Button
            onClick={() => router.push("/weekly")}
            className="gap-2"
          >
            Open Weekly Review
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}



"use client"

import * as React from "react"
import { parseISO, format } from "date-fns"
import { getDayEntries, getAvailableDayKeys } from "@/app/actions/timeline"
import { CalendarPicker } from "./calendar-picker"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { TimelineDaySection } from "./timeline-day-section"

interface TimelineJumpProps {
  onJumpComplete?: () => void
}

export function TimelineJump({ onJumpComplete }: TimelineJumpProps) {
  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>()
  const [availableDayKeys, setAvailableDayKeys] = React.useState<string[]>([])
  const [jumpedDay, setJumpedDay] = React.useState<{
    dayKey: string
    entries: any[]
  } | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)

  React.useEffect(() => {
    // Load available day keys for calendar
    getAvailableDayKeys().then((result) => {
      if (result.success) {
        setAvailableDayKeys(result.dayKeys)
      }
    })
  }, [])

  const handleDateSelect = React.useCallback(async (date: Date | undefined) => {
    if (!date) {
      setSelectedDate(undefined)
      setJumpedDay(null)
      return
    }

    setSelectedDate(date)
    const dayKey = format(date, "yyyy-MM-dd")

    setIsLoading(true)
    const result = await getDayEntries(dayKey)
    setIsLoading(false)

    if (result.success) {
      setJumpedDay({
        dayKey,
        entries: result.entries,
      })
      onJumpComplete?.()
    }
  }, [onJumpComplete])

  const handleClear = () => {
    setSelectedDate(undefined)
    setJumpedDay(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <CalendarPicker
          selectedDate={selectedDate}
          onDateSelect={handleDateSelect}
          availableDates={availableDayKeys}
        />
        {jumpedDay && (
          <Button variant="ghost" size="sm" onClick={handleClear} className="gap-2">
            <X className="size-4" />
            Clear
          </Button>
        )}
      </div>

      {isLoading && (
        <div className="py-8 text-center text-sm text-muted-foreground">
          Loading...
        </div>
      )}

      {jumpedDay && !isLoading && (
        <TimelineDaySection
          dayKey={jumpedDay.dayKey}
          entries={jumpedDay.entries}
          defaultExpanded={true}
        />
      )}
    </div>
  )
}


"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

interface CalendarPickerProps {
  selectedDate?: Date
  onDateSelect: (date: Date | undefined) => void
  availableDates?: string[] // dayKeys that have entries
}

export function CalendarPicker({
  selectedDate,
  onDateSelect,
  availableDates = [],
}: CalendarPickerProps) {
  const [isOpen, setIsOpen] = React.useState(false)

  // Convert dayKeys to Date objects for calendar
  const datesWithEntries = React.useMemo(() => {
    return availableDates.map((dayKey) => {
      const [year, month, day] = dayKey.split("-").map(Number)
      return new Date(year, month - 1, day)
    })
  }, [availableDates])

  // Check if a date has entries
  const hasEntries = (date: Date) => {
    const dayKey = format(date, "yyyy-MM-dd")
    return availableDates.includes(dayKey)
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-[240px] justify-start text-left font-normal",
            !selectedDate && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 size-4" />
          {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={(date) => {
            onDateSelect(date)
            setIsOpen(false)
          }}
          modifiers={{
            hasEntries: datesWithEntries,
          }}
          modifiersClassNames={{
            hasEntries: "bg-accent text-accent-foreground font-semibold",
          }}
        />
      </PopoverContent>
    </Popover>
  )
}


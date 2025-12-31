"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { X } from "lucide-react"

interface Tag {
  id: string
  name: string
  color: string | null
}

interface Person {
  id: string
  name: string
}

interface DashboardFiltersProps {
  tags: Tag[]
  people: Person[]
  onFiltersChange: (filters: {
    type?: EntryType
    tagId?: string
    personId?: string
  }) => void
}

export function DashboardFilters({
  tags,
  people,
  onFiltersChange,
}: DashboardFiltersProps) {
  const [typeFilter, setTypeFilter] = React.useState<EntryType | "all">("all")
  const [tagFilter, setTagFilter] = React.useState<string | "all">("all")
  const [personFilter, setPersonFilter] = React.useState<string | "all">("all")

  React.useEffect(() => {
    const filters: {
      type?: EntryType
      tagId?: string
      personId?: string
    } = {}

    if (typeFilter !== "all") {
      filters.type = typeFilter
    }
    if (tagFilter !== "all") {
      filters.tagId = tagFilter
    }
    if (personFilter !== "all") {
      filters.personId = personFilter
    }

    onFiltersChange(filters)
  }, [typeFilter, tagFilter, personFilter, onFiltersChange])

  const hasActiveFilters = typeFilter !== "all" || tagFilter !== "all" || personFilter !== "all"

  const clearFilters = () => {
    setTypeFilter("all")
    setTagFilter("all")
    setPersonFilter("all")
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Type Filter */}
      <Select value={typeFilter} onValueChange={(value) => setTypeFilter(value as EntryType | "all")}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="All Types" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          <SelectItem value={EntryType.NOTE}>Note</SelectItem>
          <SelectItem value={EntryType.LINK}>Link</SelectItem>
          <SelectItem value={EntryType.TASK}>Task</SelectItem>
          <SelectItem value={EntryType.SCREENSHOT}>Screenshot</SelectItem>
          <SelectItem value={EntryType.VOICE}>Voice</SelectItem>
        </SelectContent>
      </Select>

      {/* Tag Filter */}
      <Select value={tagFilter} onValueChange={setTagFilter}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="All Tags" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Tags</SelectItem>
          {tags.map((tag) => (
            <SelectItem key={tag.id} value={tag.id}>
              {tag.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Person Filter */}
      <Select value={personFilter} onValueChange={setPersonFilter}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="All People" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All People</SelectItem>
          {people.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {person.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-2">
          <X className="size-4" />
          Clear
        </Button>
      )}
    </div>
  )
}


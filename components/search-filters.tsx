"use client"

import * as React from "react"
import { EntryType } from "@prisma/client"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { X } from "lucide-react"
import { TagPicker } from "./tag-picker"
import { PeoplePicker } from "./people-picker"

interface Tag {
  id: string
  name: string
  color: string | null
}

interface Person {
  id: string
  name: string
}

interface SearchFiltersProps {
  tags: Tag[]
  people: Person[]
  filters: {
    type?: EntryType
    tagIds?: string[]
    personIds?: string[]
    dateFrom?: string
    dateTo?: string
  }
  onFiltersChange: (filters: {
    type?: EntryType
    tagIds?: string[]
    personIds?: string[]
    dateFrom?: string
    dateTo?: string
  }) => void
}

export function SearchFilters({
  tags,
  people,
  filters,
  onFiltersChange,
}: SearchFiltersProps) {
  const hasActiveFilters =
    filters.type ||
    (filters.tagIds && filters.tagIds.length > 0) ||
    (filters.personIds && filters.personIds.length > 0) ||
    filters.dateFrom ||
    filters.dateTo

  const clearFilters = () => {
    onFiltersChange({
      type: undefined,
      tagIds: [],
      personIds: [],
      dateFrom: undefined,
      dateTo: undefined,
    })
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        {hasActiveFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-2">
            <X className="size-4" />
            Clear
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {/* Type Filter */}
        <div className="space-y-2">
          <Label>Type</Label>
          <Select
            value={filters.type || "all"}
            onValueChange={(value) =>
              onFiltersChange({
                ...filters,
                type: value === "all" ? undefined : (value as EntryType),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value={EntryType.NOTE}>Note</SelectItem>
              <SelectItem value={EntryType.LINK}>Link</SelectItem>
              <SelectItem value={EntryType.TASK}>Task</SelectItem>
              <SelectItem value={EntryType.SCREENSHOT}>Screenshot</SelectItem>
              <SelectItem value={EntryType.VOICE}>Voice</SelectItem>
              <SelectItem value={EntryType.REFLECTION}>Reflection</SelectItem>
              <SelectItem value={EntryType.WEEKLY_REFLECTION}>Weekly Review</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex gap-2 flex-wrap">
            <Button
              variant={filters.type === EntryType.REFLECTION ? "default" : "outline"}
              size="sm"
              className="flex-1"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  type: filters.type === EntryType.REFLECTION ? undefined : EntryType.REFLECTION,
                })
              }
            >
              Reviews
            </Button>
            <Button
              variant={filters.type === EntryType.WEEKLY_REFLECTION ? "default" : "outline"}
              size="sm"
              className="flex-1"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  type: filters.type === EntryType.WEEKLY_REFLECTION ? undefined : EntryType.WEEKLY_REFLECTION,
                })
              }
            >
              Weekly reviews
            </Button>
          </div>
        </div>

        {/* Tags Filter */}
        <div className="space-y-2">
          <Label>Tags</Label>
          <TagPicker
            selectedTagIds={filters.tagIds || []}
            onSelectionChange={(tagIds) =>
              onFiltersChange({ ...filters, tagIds })
            }
          />
        </div>

        {/* People Filter */}
        <div className="space-y-2">
          <Label>People</Label>
          <PeoplePicker
            selectedPersonIds={filters.personIds || []}
            onSelectionChange={(personIds) =>
              onFiltersChange({ ...filters, personIds })
            }
          />
        </div>

        {/* Date Range */}
        <div className="space-y-2">
          <Label>Date Range</Label>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="dateFrom" className="text-xs text-muted-foreground">
                From
              </Label>
              <Input
                id="dateFrom"
                type="date"
                value={filters.dateFrom || ""}
                onChange={(e) =>
                  onFiltersChange({ ...filters, dateFrom: e.target.value || undefined })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dateTo" className="text-xs text-muted-foreground">
                To
              </Label>
              <Input
                id="dateTo"
                type="date"
                value={filters.dateTo || ""}
                onChange={(e) =>
                  onFiltersChange({ ...filters, dateTo: e.target.value || undefined })
                }
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}


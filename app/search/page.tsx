"use client"

import * as React from "react"
import { searchEntries, getSearchFilters } from "@/app/actions/search"
import { SearchBar } from "@/components/search-bar"
import { SearchFilters } from "@/components/search-filters"
import { SearchResults } from "@/components/search-results"
import { EntryDetailDrawer } from "@/components/entry-detail-drawer"
import { EmptyState } from "@/components/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { EntryType } from "@prisma/client"
import { Loader2, Search as SearchIcon } from "lucide-react"

interface Entry {
  id: string
  type: EntryType
  title: string | null
  content: string | null
  url: string | null
  sourceApp?: string | null
  mood?: string | null
  energy?: number | null
  dayKey?: string
  createdAt: Date
  updatedAt?: Date
  tags: Array<{ tag: { id: string; name: string; color: string | null } }>
  persons: Array<{ person: { id: string; name: string } }>
}

export default function Search() {
  const [query, setQuery] = React.useState("")
  const [semanticBoost, setSemanticBoost] = React.useState(false)
  const [filters, setFilters] = React.useState<{
    type?: EntryType
    tagIds?: string[]
    personIds?: string[]
    dateFrom?: string
    dateTo?: string
  }>({})
  const [entries, setEntries] = React.useState<Entry[]>([])
  const [total, setTotal] = React.useState(0)
  const [isLoading, setIsLoading] = React.useState(false)
  const [selectedEntry, setSelectedEntry] = React.useState<Entry | null>(null)
  const [isDrawerOpen, setIsDrawerOpen] = React.useState(false)
  const [availableTags, setAvailableTags] = React.useState<any[]>([])
  const [availablePeople, setAvailablePeople] = React.useState<any[]>([])
  const [offset, setOffset] = React.useState(0)
  const [hasMore, setHasMore] = React.useState(false)

  // Load available filters on mount
  React.useEffect(() => {
    getSearchFilters().then((result) => {
      if (result.success) {
        setAvailableTags(result.tags)
        setAvailablePeople(result.people)
      }
    })
  }, [])

  const performSearch = React.useCallback(
    async (resetOffset = true) => {
      if (!query.trim() && Object.keys(filters).length === 0) {
        setEntries([])
        setTotal(0)
        setHasMore(false)
        return
      }

      setIsLoading(true)
      const currentOffset = resetOffset ? 0 : offset

      const result = await searchEntries({
        query: query.trim() || undefined,
        ...filters,
        limit: 50,
        offset: currentOffset,
        semanticBoost,
      })

      if (result.success) {
        if (resetOffset) {
          setEntries(result.entries as Entry[])
          setOffset(0)
        } else {
          setEntries((prev) => [...prev, ...(result.entries as Entry[])])
        }
        setTotal(result.total)
        setHasMore(result.hasMore)
      }
      setIsLoading(false)
    },
    [query, filters, offset, semanticBoost]
  )

  const handleSearch = () => {
    performSearch(true)
  }

  const handleFiltersChange = (newFilters: typeof filters) => {
    setFilters(newFilters)
    setOffset(0)
  }

  const handleEntryClick = (entry: Entry) => {
    setSelectedEntry(entry)
    setIsDrawerOpen(true)
  }

  const handleEntryUpdated = (updatedEntry: Entry) => {
    setSelectedEntry(updatedEntry)
    // Update in results list
    setEntries((prev) =>
      prev.map((e) => (e.id === updatedEntry.id ? updatedEntry : e))
    )
  }

  const handleEntryDeleted = (entryId: string) => {
    setEntries((prev) => prev.filter((e) => e.id !== entryId))
    setTotal((prev) => prev - 1)
    setSelectedEntry(null)
    setIsDrawerOpen(false)
  }

  const handleLoadMore = () => {
    const newOffset = offset + 50
    setOffset(newOffset)
    performSearch(false)
  }

  // Auto-search when filters change (debounced)
  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (query.trim() || Object.keys(filters).length > 0) {
        performSearch(true)
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [filters, query, performSearch])

  return (
    <div className="p-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Search</h1>
          <p className="mt-2 text-muted-foreground">
            Search through all your entries by keyword or filter by tags, people, type, and date.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {/* Filters Sidebar */}
          <div className="lg:col-span-1">
            <SearchFilters
              tags={availableTags}
              people={availablePeople}
              filters={filters}
              onFiltersChange={handleFiltersChange}
            />
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Search Bar */}
            <div className="space-y-4">
              <SearchBar
                value={query}
                onChange={setQuery}
                onSearch={handleSearch}
                isLoading={isLoading}
              />
              
              {/* Semantic Boost Toggle */}
              <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="semantic-boost"
                    checked={semanticBoost}
                    onCheckedChange={setSemanticBoost}
                  />
                  <Label htmlFor="semantic-boost" className="cursor-pointer">
                    Semantic boost
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Use AI embeddings to find semantically similar entries
                </p>
              </div>
            </div>

            {/* Results */}
            {isLoading && entries.length === 0 ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-32 w-full rounded-2xl" />
                ))}
              </div>
            ) : entries.length === 0 && (query.trim() || Object.keys(filters).length > 0) ? (
              <EmptyState
                icon={SearchIcon}
                title="No results found"
                description="Try adjusting your search query or filters."
              />
            ) : entries.length === 0 ? (
              <EmptyState
                icon={SearchIcon}
                title="Start searching"
                description="Enter a search query or use filters to find entries."
              />
            ) : (
              <>
                <div className="text-sm text-muted-foreground">
                  Found {total} {total === 1 ? "result" : "results"}
                </div>
                <SearchResults
                  entries={entries}
                  query={query}
                  onEntryClick={handleEntryClick}
                />
                {hasMore && (
                  <div className="flex justify-center pt-4">
                    <Button
                      variant="outline"
                      onClick={handleLoadMore}
                      disabled={isLoading}
                      className="gap-2"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Loading...
                        </>
                      ) : (
                        "Load more"
                      )}
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Entry Detail Drawer */}
      <EntryDetailDrawer
        entry={selectedEntry}
        open={isDrawerOpen}
        onOpenChange={setIsDrawerOpen}
        onEntryUpdated={handleEntryUpdated}
        onEntryDeleted={handleEntryDeleted}
      />
    </div>
  )
}

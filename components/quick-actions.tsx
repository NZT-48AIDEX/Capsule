"use client"

import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { EntryType } from "@prisma/client"
import { FileText, CheckSquare, Link as LinkIcon, Search } from "lucide-react"

export function QuickActions() {
  const router = useRouter()

  const handleNewEntry = (type: EntryType) => {
    router.push(`/capture?type=${type}`)
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() => handleNewEntry(EntryType.NOTE)}
        className="gap-2"
      >
        <FileText className="size-4" />
        New Note
      </Button>
      <Button
        variant="outline"
        onClick={() => handleNewEntry(EntryType.TASK)}
        className="gap-2"
      >
        <CheckSquare className="size-4" />
        New Task
      </Button>
      <Button
        variant="outline"
        onClick={() => handleNewEntry(EntryType.LINK)}
        className="gap-2"
      >
        <LinkIcon className="size-4" />
        New Link
      </Button>
      <Button variant="outline" onClick={() => router.push("/search")} className="gap-2">
        <Search className="size-4" />
        Go to Search
      </Button>
    </div>
  )
}


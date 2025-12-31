"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Camera,
  Search,
  Calendar,
  Clock,
  FileText,
  CheckSquare,
  Link as LinkIcon,
  Settings,
  BookOpen,
  Eye,
  Sparkles,
} from "lucide-react"
import { EntryType } from "@prisma/client"

interface Command {
  id: string
  label: string
  icon: React.ComponentType<{ className?: string }>
  action: string | (() => void)
  keywords?: string[]
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()

  const handleNewEntry = (type: EntryType) => {
    router.push(`/capture?type=${type}`)
    onOpenChange(false)
  }

  const handleViewLatestReflection = () => {
    router.push(`/timeline`)
    onOpenChange(false)
  }

  const navigationCommands: Command[] = [
    {
      id: "today",
      label: "Go to Today",
      icon: Calendar,
      action: "/",
      keywords: ["today", "dashboard", "home"],
    },
    {
      id: "capture",
      label: "Go to Capture",
      icon: Camera,
      action: "/capture",
      keywords: ["capture", "new", "create"],
    },
    {
      id: "search",
      label: "Go to Search",
      icon: Search,
      action: "/search",
      keywords: ["search", "find"],
    },
    {
      id: "timeline",
      label: "Go to Timeline",
      icon: Clock,
      action: "/timeline",
      keywords: ["timeline", "history"],
    },
    {
      id: "settings",
      label: "Go to Settings",
      icon: Settings,
      action: "/settings",
      keywords: ["settings", "preferences", "config"],
    },
  ]

  const quickEntryCommands: Command[] = [
    {
      id: "new-note",
      label: "New Note",
      icon: FileText,
      action: () => handleNewEntry(EntryType.NOTE),
      keywords: ["note", "text", "write"],
    },
    {
      id: "new-task",
      label: "New Task",
      icon: CheckSquare,
      action: () => handleNewEntry(EntryType.TASK),
      keywords: ["task", "todo", "checklist"],
    },
    {
      id: "new-link",
      label: "New Link",
      icon: LinkIcon,
      action: () => handleNewEntry(EntryType.LINK),
      keywords: ["link", "url", "bookmark"],
    },
  ]

  const reviewCommands: Command[] = [
    {
      id: "review-yesterday",
      label: "Daily Review: Yesterday",
      icon: BookOpen,
      action: "/review",
      keywords: ["review", "yesterday", "daily", "reflection"],
    },
    {
      id: "view-latest-reflection",
      label: "Daily Review: View Latest Reflection",
      icon: Eye,
      action: handleViewLatestReflection,
      keywords: ["review", "latest", "reflection", "view"],
    },
  ]

  const allCommands = [...navigationCommands, ...reviewCommands, ...quickEntryCommands]

  const handleSelect = (command: Command) => {
    if (typeof command.action === "string") {
      router.push(command.action)
    } else {
      command.action()
    }
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Type a command or search..." />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {navigationCommands.map((command) => {
            const Icon = command.icon
            return (
              <CommandItem
                key={command.id}
                value={`${command.label} ${command.keywords?.join(" ") || ""}`}
                onSelect={() => handleSelect(command)}
              >
                <Icon className="size-4" />
                <span>{command.label}</span>
              </CommandItem>
            )
          })}
        </CommandGroup>
        {reviewCommands.length > 0 && (
          <CommandGroup heading="Review">
            {reviewCommands.map((command) => {
              const Icon = command.icon
              return (
                <CommandItem
                  key={command.id}
                  value={`${command.label} ${command.keywords?.join(" ") || ""}`}
                  onSelect={() => handleSelect(command)}
                >
                  <Icon className="size-4" />
                  <span>{command.label}</span>
                </CommandItem>
              )
            })}
          </CommandGroup>
        )}
        <CommandGroup heading="Quick Create">
          {quickEntryCommands.map((command) => {
            const Icon = command.icon
            return (
              <CommandItem
                key={command.id}
                value={`${command.label} ${command.keywords?.join(" ") || ""}`}
                onSelect={() => handleSelect(command)}
              >
                <Icon className="size-4" />
                <span>{command.label}</span>
              </CommandItem>
            )
          })}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}


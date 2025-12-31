"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Search } from "lucide-react"
import { CommandPalette } from "./command-palette"

export function CommandBar() {
  const [open, setOpen] = React.useState(false)

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen((open) => !open)
      }
    }

    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [])

  return (
    <>
      <div className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-background/80 backdrop-blur-sm px-8">
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="h-9 w-64 justify-start gap-2 text-sm text-muted-foreground"
            onClick={() => setOpen(true)}
          >
            <Search className="size-4" />
            <span>Search or run command...</span>
            <kbd className="pointer-events-none ml-auto hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium opacity-100 sm:flex">
              <span className="text-xs">⌘</span>K
            </kbd>
          </Button>
        </div>
      </div>
      <CommandPaletteWrapper open={open} onOpenChange={setOpen} />
    </>
  )
}

function CommandPaletteWrapper({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return <CommandPalette open={open} onOpenChange={onOpenChange} />
}


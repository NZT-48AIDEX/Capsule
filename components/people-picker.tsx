"use client"

import * as React from "react"
import { Check, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { createPerson, getAllPeople } from "@/app/actions/people"
import { cn } from "@/lib/utils"

interface Person {
  id: string
  name: string
  notes?: string | null
}

interface PeoplePickerProps {
  selectedPersonIds: string[]
  onSelectionChange: (personIds: string[]) => void
}

export function PeoplePicker({
  selectedPersonIds,
  onSelectionChange,
}: PeoplePickerProps) {
  const [open, setOpen] = React.useState(false)
  const [people, setPeople] = React.useState<Person[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [newPersonName, setNewPersonName] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  React.useEffect(() => {
    loadPeople()
  }, [])

  const loadPeople = async () => {
    setIsLoading(true)
    const result = await getAllPeople()
    if (result.success) {
      setPeople(result.people)
    }
    setIsLoading(false)
  }

  const handleCreatePerson = async () => {
    if (!newPersonName.trim()) return

    setIsCreating(true)
    const result = await createPerson({ name: newPersonName.trim() })
    if (result.success && result.person) {
      setPeople((prev) => [...prev, result.person!])
      onSelectionChange([...selectedPersonIds, result.person.id])
      setNewPersonName("")
    }
    setIsCreating(false)
  }

  const togglePerson = (personId: string) => {
    if (selectedPersonIds.includes(personId)) {
      onSelectionChange(selectedPersonIds.filter((id) => id !== personId))
    } else {
      onSelectionChange([...selectedPersonIds, personId])
    }
  }

  const selectedPeople = people.filter((person) => selectedPersonIds.includes(person.id))

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {selectedPeople.map((person) => (
          <div
            key={person.id}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-accent px-3 py-1 text-sm"
          >
            <span>{person.name}</span>
            <button
              type="button"
              onClick={() => togglePerson(person.id)}
              className="hover:text-destructive"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              + Add People
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Select People</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Create new person..."
                  value={newPersonName}
                  onChange={(e) => setNewPersonName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      handleCreatePerson()
                    }
                  }}
                />
                <Button
                  type="button"
                  onClick={handleCreatePerson}
                  disabled={!newPersonName.trim() || isCreating}
                  size="sm"
                >
                  Create
                </Button>
              </div>
              <Command>
                <CommandInput placeholder="Search people..." />
                <CommandList>
                  {isLoading ? (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                      Loading...
                    </div>
                  ) : people.length === 0 ? (
                    <CommandEmpty>No people found.</CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {people.map((person) => {
                        const isSelected = selectedPersonIds.includes(person.id)
                        return (
                          <CommandItem
                            key={person.id}
                            onSelect={() => togglePerson(person.id)}
                            className="flex items-center gap-2"
                          >
                            <div
                              className={cn(
                                "flex size-4 items-center justify-center rounded border",
                                isSelected && "bg-primary border-primary"
                              )}
                            >
                              {isSelected && <Check className="size-3 text-primary-foreground" />}
                            </div>
                            <span>{person.name}</span>
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  )}
                </CommandList>
              </Command>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}


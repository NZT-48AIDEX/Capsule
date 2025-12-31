"use client"

import * as React from "react"
import { Check, X, Plus } from "lucide-react"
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
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { createProject, listProjects } from "@/app/actions/projects"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Loader2 } from "lucide-react"

interface Project {
  id: string
  name: string
  color: string | null
}

interface ProjectPickerProps {
  selectedProjectId: string | null
  onSelectionChange: (projectId: string | null) => void
  disabled?: boolean
}

export function ProjectPicker({ selectedProjectId, onSelectionChange, disabled }: ProjectPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [projects, setProjects] = React.useState<Project[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState("")
  const [newProjectName, setNewProjectName] = React.useState("")
  const [isCreating, setIsCreating] = React.useState(false)

  React.useEffect(() => {
    loadProjects()
  }, [])

  const loadProjects = async () => {
    setIsLoading(true)
    const result = await listProjects()
    if (result.success) {
      setProjects(result.projects.map((p) => ({ id: p.id, name: p.name, color: p.color })))
    }
    setIsLoading(false)
  }

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return

    setIsCreating(true)
    const result = await createProject({ name: newProjectName.trim() })
    if (result.success && result.project) {
      const newProject = {
        id: result.project.id,
        name: result.project.name,
        color: result.project.color,
      }
      setProjects((prev) => [...prev, newProject])
      onSelectionChange(newProject.id)
      setNewProjectName("")
      setSearchQuery("")
    }
    setIsCreating(false)
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId)

  // Filter projects based on search
  const filteredProjects = React.useMemo(() => {
    if (!searchQuery.trim()) return projects
    const query = searchQuery.toLowerCase()
    return projects.filter((p) => p.name.toLowerCase().includes(query))
  }, [projects, searchQuery])

  // Check if search query matches a project name exactly (for quick create)
  const exactMatch = React.useMemo(() => {
    if (!searchQuery.trim()) return false
    const query = searchQuery.trim().toLowerCase()
    return projects.some((p) => p.name.toLowerCase() === query)
  }, [projects, searchQuery])

  const showCreateOption = searchQuery.trim() && !exactMatch && searchQuery.trim() !== newProjectName.trim()

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            className="w-full justify-start text-left font-normal"
            disabled={disabled}
          >
            {selectedProject ? (
              <div className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: selectedProject.color || "#3b82f6" }}
                />
                <span>{selectedProject.name}</span>
              </div>
            ) : (
              <span className="text-muted-foreground">No project</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[300px] p-0" align="start">
          <Command>
            <CommandInput
              placeholder="Search projects..."
              value={searchQuery}
              onValueChange={setSearchQuery}
            />
            <CommandList>
              {isLoading ? (
                <div className="py-6 text-center text-sm text-muted-foreground">
                  <Loader2 className="size-4 animate-spin mx-auto mb-2" />
                  Loading...
                </div>
              ) : (
                <>
                  {/* Quick create option */}
                  {showCreateOption && (
                    <CommandGroup>
                      <CommandItem
                        onSelect={() => {
                          setNewProjectName(searchQuery.trim())
                          handleCreateProject()
                        }}
                        className="flex items-center gap-2"
                      >
                        <Plus className="size-4" />
                        <span>Create &quot;{searchQuery.trim()}&quot;</span>
                      </CommandItem>
                    </CommandGroup>
                  )}

                  {/* No project option */}
                  <CommandGroup>
                    <CommandItem
                      onSelect={() => {
                        onSelectionChange(null)
                        setOpen(false)
                      }}
                      className="flex items-center gap-2"
                    >
                      <div
                        className={cn(
                          "flex size-4 items-center justify-center rounded border",
                          !selectedProjectId && "bg-primary border-primary"
                        )}
                      >
                        {!selectedProjectId && <Check className="size-3 text-primary-foreground" />}
                      </div>
                      <span>No project</span>
                    </CommandItem>
                  </CommandGroup>

                  {/* Projects list */}
                  {filteredProjects.length === 0 && !showCreateOption ? (
                    <CommandEmpty>No projects found.</CommandEmpty>
                  ) : (
                    <CommandGroup>
                      {filteredProjects.map((project) => {
                        const isSelected = selectedProjectId === project.id
                        return (
                          <CommandItem
                            key={project.id}
                            onSelect={() => {
                              onSelectionChange(project.id)
                              setOpen(false)
                            }}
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
                            <div
                              className="h-3 w-3 rounded-full shrink-0"
                              style={{ backgroundColor: project.color || "#3b82f6" }}
                            />
                            <span>{project.name}</span>
                          </CommandItem>
                        )
                      })}
                    </CommandGroup>
                  )}
                </>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      {/* Selected project badge (if selected) */}
      {selectedProject && (
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5">
            <div
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: selectedProject.color || "#3b82f6" }}
            />
            {selectedProject.name}
            <button
              type="button"
              onClick={() => onSelectionChange(null)}
              className="ml-1 hover:text-destructive"
            >
              <X className="size-3" />
            </button>
          </Badge>
        </div>
      )}
    </div>
  )
}


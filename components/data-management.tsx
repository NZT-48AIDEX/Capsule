"use client"

import * as React from "react"
import { exportData } from "@/app/actions/export"
import { importData } from "@/app/actions/import"
import { Button } from "@/components/ui/button"
import { Download, Upload, AlertCircle, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

interface ImportStats {
  entries: { created: number; updated: number; skipped: number }
  tags: { created: number; updated: number; skipped: number }
  people: { created: number; updated: number; skipped: number }
  relations: { tags: number; people: number }
  settings: { created: number; updated: number }
  embeddings: { created: number; updated: number }
}

interface IntegrityReport {
  orphanedEntryTags: number
  orphanedEntryPeople: number
  missingEmbeddings: number
  duplicateEntries: number
  duplicateTags: number
  duplicatePeople: number
}

export function DataManagement() {
  const [isExporting, setIsExporting] = React.useState(false)
  const [isImporting, setIsImporting] = React.useState(false)
  const [importStats, setImportStats] = React.useState<ImportStats | null>(null)
  const [integrityReport, setIntegrityReport] = React.useState<IntegrityReport | null>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const result = await exportData()

      if (result.success && result.data) {
        // Create blob and download
      const blob = new Blob([JSON.stringify(result.data, null, 2)], {
        type: "application/json",
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `capsule-export-${new Date().toISOString().split("T")[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

        toast.success("Data exported successfully")
      } else {
        toast.error(result.error || "Failed to export data")
      }
    } catch (error) {
      console.error("Export error:", error)
      toast.error("Failed to export data")
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsImporting(true)
    setImportStats(null)
    setIntegrityReport(null)

    try {
      const text = await file.text()
      const jsonData = JSON.parse(text)

      const result = await importData(jsonData)

      if (result.success) {
        setImportStats(result.stats || null)
        setIntegrityReport(result.integrityReport || null)
        toast.success("Data imported successfully")
      } else {
        toast.error(
          result.errors?.join(", ") || "Failed to import data. Please check the file format."
        )
      }
    } catch (error) {
      console.error("Import error:", error)
      if (error instanceof SyntaxError) {
        toast.error("Invalid JSON file")
      } else {
        toast.error("Failed to import data")
      }
    } finally {
      setIsImporting(false)
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleImportClick = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Data Management</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Export your data as JSON or import from a previous export.
        </p>
      </div>

      <div className="space-y-4">
        {/* Export */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
          <div className="space-y-0.5">
            <div className="font-medium">Export Data</div>
            <p className="text-sm text-muted-foreground">
              Download all your entries, tags, people, and settings as JSON
            </p>
          </div>
          <Button onClick={handleExport} disabled={isExporting} variant="outline">
            {isExporting ? (
              "Exporting..."
            ) : (
              <>
                <Download className="mr-2 size-4" />
                Export JSON
              </>
            )}
          </Button>
        </div>

        {/* Import */}
        <div className="flex items-center justify-between rounded-lg border border-border bg-card p-4">
          <div className="space-y-0.5">
            <div className="font-medium">Import Data</div>
            <p className="text-sm text-muted-foreground">
              Upload a JSON file to import entries, tags, people, and settings
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
            />
            <Button onClick={handleImportClick} disabled={isImporting} variant="outline">
              {isImporting ? (
                "Importing..."
              ) : (
                <>
                  <Upload className="mr-2 size-4" />
                  Import JSON
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Import Stats */}
      {importStats && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-4 font-semibold">Import Statistics</h3>
          <div className="space-y-3 text-sm">
            <div>
              <div className="font-medium">Entries</div>
              <div className="text-muted-foreground">
                Created: {importStats.entries.created}, Updated: {importStats.entries.updated},
                Skipped: {importStats.entries.skipped}
              </div>
            </div>
            <div>
              <div className="font-medium">Tags</div>
              <div className="text-muted-foreground">
                Created: {importStats.tags.created}, Updated: {importStats.tags.updated},
                Skipped: {importStats.tags.skipped}
              </div>
            </div>
            <div>
              <div className="font-medium">People</div>
              <div className="text-muted-foreground">
                Created: {importStats.people.created}, Updated: {importStats.people.updated},
                Skipped: {importStats.people.skipped}
              </div>
            </div>
            <div>
              <div className="font-medium">Relations</div>
              <div className="text-muted-foreground">
                Entry-Tag: {importStats.relations.tags}, Entry-Person:{" "}
                {importStats.relations.people}
              </div>
            </div>
            {importStats.settings && (
              <div>
                <div className="font-medium">Settings</div>
                <div className="text-muted-foreground">
                  Created: {importStats.settings.created}, Updated: {importStats.settings.updated}
                </div>
              </div>
            )}
            {importStats.embeddings && (
              <div>
                <div className="font-medium">Embeddings</div>
                <div className="text-muted-foreground">
                  Created: {importStats.embeddings.created}, Updated:{" "}
                  {importStats.embeddings.updated}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Integrity Report */}
      {integrityReport && (
        <div className="rounded-lg border border-border bg-card p-4">
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <AlertCircle className="size-4" />
            Data Integrity Report
          </h3>
          <div className="space-y-2 text-sm">
            {integrityReport.orphanedEntryTags > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>
                  {integrityReport.orphanedEntryTags} orphaned entry-tag relations found
                </span>
              </div>
            )}
            {integrityReport.orphanedEntryPeople > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>
                  {integrityReport.orphanedEntryPeople} orphaned entry-person relations found
                </span>
              </div>
            )}
            {integrityReport.missingEmbeddings > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>{integrityReport.missingEmbeddings} entries missing embeddings</span>
              </div>
            )}
            {integrityReport.duplicateEntries > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>{integrityReport.duplicateEntries} duplicate entries found</span>
              </div>
            )}
            {integrityReport.duplicateTags > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>{integrityReport.duplicateTags} duplicate tags found</span>
              </div>
            )}
            {integrityReport.duplicatePeople > 0 && (
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="size-4" />
                <span>{integrityReport.duplicatePeople} duplicate people found</span>
              </div>
            )}
            {integrityReport.orphanedEntryTags === 0 &&
              integrityReport.orphanedEntryPeople === 0 &&
              integrityReport.missingEmbeddings === 0 &&
              integrityReport.duplicateEntries === 0 &&
              integrityReport.duplicateTags === 0 &&
              integrityReport.duplicatePeople === 0 && (
                <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                  <CheckCircle2 className="size-4" />
                  <span>No integrity issues found</span>
                </div>
              )}
          </div>
        </div>
      )}
    </div>
  )
}


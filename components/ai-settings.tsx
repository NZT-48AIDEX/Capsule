"use client"

import * as React from "react"
import { getAISettings, updateAISettings } from "@/app/actions/settings"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Loader2, CheckCircle2, XCircle } from "lucide-react"
import { toast } from "sonner"

export function AISettings() {
  const [enabled, setEnabled] = React.useState(false)
  const [model, setModel] = React.useState("llama3.1")
  const [baseUrl, setBaseUrl] = React.useState("http://localhost:11434")
  const [isLoading, setIsLoading] = React.useState(true)
  const [isSaving, setIsSaving] = React.useState(false)
  const [isTesting, setIsTesting] = React.useState(false)
  const [testResult, setTestResult] = React.useState<{
    success: boolean
    message: string
  } | null>(null)

  React.useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    setIsLoading(true)
    const settings = await getAISettings()
    setEnabled(settings.enabled)
    setModel(settings.model)
    setBaseUrl(settings.baseUrl)
    setIsLoading(false)
  }

  const handleSave = async () => {
    setIsSaving(true)
    const result = await updateAISettings({
      enabled,
      model,
      baseUrl,
    })

    if (result.success) {
      toast.success("Settings saved successfully")
    } else {
      toast.error(result.error || "Failed to save settings")
    }
    setIsSaving(false)
  }

  const handleTestConnection = async () => {
    setIsTesting(true)
    setTestResult(null)

    try {
      const response = await fetch("/api/ollama/ping")
      const data = await response.json()

      if (data.success) {
        setTestResult({
          success: true,
          message: "Connection successful! Ollama is running.",
        })
        toast.success("Connection test successful")
      } else {
        setTestResult({
          success: false,
          message: data.error || "Connection failed",
        })
        toast.error(data.error || "Connection test failed")
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Connection test failed"
      setTestResult({
        success: false,
        message,
      })
      toast.error(message)
    } finally {
      setIsTesting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">AI Auto-Tagging</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Automatically suggest tags, people, and summaries for your entries
          using Ollama.
        </p>
      </div>

      <div className="space-y-6">
        {/* Enable Toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="ai-enabled">Enable AI auto-tagging</Label>
            <p className="text-sm text-muted-foreground">
              Automatically analyze entries and suggest tags, people, and
              summaries
            </p>
          </div>
          <Switch
            id="ai-enabled"
            checked={enabled}
            onCheckedChange={setEnabled}
          />
        </div>

        {/* Model Name */}
        <div className="space-y-2">
          <Label htmlFor="ai-model">Model Name</Label>
          <Input
            id="ai-model"
            value={model}
            onChange={(e) => setModel(e.target.value)}
            placeholder="llama3.1"
            disabled={!enabled}
          />
          <p className="text-xs text-muted-foreground">
            The Ollama model to use for tagging (e.g., llama3.1, mistral,
            etc.)
          </p>
        </div>

        {/* Base URL */}
        <div className="space-y-2">
          <Label htmlFor="ai-base-url">Ollama Base URL</Label>
          <Input
            id="ai-base-url"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="http://localhost:11434"
            disabled={!enabled}
          />
          <p className="text-xs text-muted-foreground">
            The base URL where Ollama is running
          </p>
        </div>

        {/* Test Connection */}
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={handleTestConnection}
            disabled={!enabled || isTesting}
          >
            {isTesting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Testing...
              </>
            ) : (
              "Test Connection"
            )}
          </Button>
          {testResult && (
            <div className="flex items-center gap-2 text-sm">
              {testResult.success ? (
                <>
                  <CheckCircle2 className="size-4 text-green-600 dark:text-green-400" />
                  <span className="text-green-600 dark:text-green-400">
                    {testResult.message}
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="size-4 text-red-600 dark:text-red-400" />
                  <span className="text-red-600 dark:text-red-400">
                    {testResult.message}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Save Button */}
        <div className="pt-4">
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Settings"
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}


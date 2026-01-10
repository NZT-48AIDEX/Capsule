/**
 * Safely converts an unknown error to a user-friendly string message.
 * Used for displaying errors in toast notifications and UI.
 * 
 * @param error - The error to convert (can be string, Error, ZodIssue[], or unknown)
 * @param fallback - Default message if error cannot be converted
 * @returns A user-friendly error message string
 */
export function toUserMessage(error: unknown, fallback: string = "An error occurred"): string {
  // String errors - return as-is
  if (typeof error === "string") {
    return error
  }

  // Error objects - use the message
  if (error instanceof Error) {
    return error.message || fallback
  }

  // Arrays of objects with message property (e.g., ZodIssue[])
  if (Array.isArray(error)) {
    const messages = error
      .map((item) => {
        if (typeof item === "string") {
          return item
        }
        if (item && typeof item === "object" && "message" in item) {
          return String(item.message)
        }
        return null
      })
      .filter((msg): msg is string => msg !== null)

    if (messages.length > 0) {
      return messages.join(", ")
    }
  }

  // Objects with message property (but not Error instance)
  if (error && typeof error === "object" && "message" in error) {
    const message = String(error.message)
    if (message) {
      return message
    }
  }

  // Fallback for any other type
  return fallback
}


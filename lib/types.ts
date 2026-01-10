// Shared types that can be used in both server and client code
// DO NOT import from @prisma/client here - this file is used in client components

export const EntryType = {
  NOTE: "NOTE",
  LINK: "LINK",
  SCREENSHOT: "SCREENSHOT",
  VOICE: "VOICE",
  TASK: "TASK",
  REFLECTION: "REFLECTION",
  WEEKLY_REFLECTION: "WEEKLY_REFLECTION",
} as const

export type EntryType = typeof EntryType[keyof typeof EntryType]


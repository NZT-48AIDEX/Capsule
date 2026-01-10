import { PrismaClient } from "@prisma/client"
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3"

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Detect database type from DATABASE_URL
const dbUrl = process.env.DATABASE_URL || "file:./dev.db"
const isSqlite = dbUrl.startsWith("file:")

// For SQLite, use better-sqlite3 adapter
// For Postgres, use standard PrismaClient
const clientConfig = isSqlite
  ? {
      adapter: new PrismaBetterSqlite3({ url: dbUrl }),
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    }
  : {
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient(clientConfig as any)

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma


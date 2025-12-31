#!/usr/bin/env tsx

/**
 * Reset database and seed with fresh data
 * Usage: npm run reset-seed
 */

import { execSync } from "child_process"
import { existsSync } from "fs"
import { join } from "path"

const dbPath = join(process.cwd(), "dev.db")

console.log("🔄 Resetting database...")

// Delete database if it exists
if (existsSync(dbPath)) {
  execSync(`rm ${dbPath}`, { stdio: "inherit" })
  console.log("✅ Database deleted")
}

// Run migrations
console.log("📦 Running migrations...")
execSync("npm run db:migrate", { stdio: "inherit" })

// Run seed
console.log("🌱 Seeding database...")
execSync("npm run db:seed", { stdio: "inherit" })

console.log("✅ Database reset and seeded successfully!")


-- AlterTable
ALTER TABLE "Entry" ADD COLUMN "weekKey" TEXT;

-- CreateTable
CREATE TABLE "WeeklyLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "weeklyId" TEXT NOT NULL,
    "dailyReflectionId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WeeklyLink_weeklyId_fkey" FOREIGN KEY ("weeklyId") REFERENCES "Entry" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WeeklyLink_dailyReflectionId_fkey" FOREIGN KEY ("dailyReflectionId") REFERENCES "Entry" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "WeeklyLink_weeklyId_idx" ON "WeeklyLink"("weeklyId");

-- CreateIndex
CREATE INDEX "WeeklyLink_dailyReflectionId_idx" ON "WeeklyLink"("dailyReflectionId");

-- CreateIndex
CREATE INDEX "Entry_weekKey_idx" ON "Entry"("weekKey");

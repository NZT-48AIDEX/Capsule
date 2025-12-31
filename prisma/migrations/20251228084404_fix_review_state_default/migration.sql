-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ReviewState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayKey" TEXT NOT NULL,
    "reviewedDayKey" TEXT NOT NULL,
    "mattered" TEXT NOT NULL DEFAULT '',
    "unresolved" TEXT NOT NULL DEFAULT '',
    "next" TEXT NOT NULL DEFAULT '',
    "linkedEntryIds" TEXT NOT NULL DEFAULT '[]',
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_ReviewState" ("createdAt", "dayKey", "id", "linkedEntryIds", "mattered", "next", "reviewedDayKey", "unresolved", "updatedAt") SELECT "createdAt", "dayKey", "id", "linkedEntryIds", "mattered", "next", "reviewedDayKey", "unresolved", "updatedAt" FROM "ReviewState";
DROP TABLE "ReviewState";
ALTER TABLE "new_ReviewState" RENAME TO "ReviewState";
CREATE INDEX "ReviewState_dayKey_idx" ON "ReviewState"("dayKey");
CREATE INDEX "ReviewState_reviewedDayKey_idx" ON "ReviewState"("reviewedDayKey");
CREATE UNIQUE INDEX "ReviewState_dayKey_reviewedDayKey_key" ON "ReviewState"("dayKey", "reviewedDayKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

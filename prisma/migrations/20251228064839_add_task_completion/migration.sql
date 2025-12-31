-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Entry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT,
    "content" TEXT,
    "url" TEXT,
    "sourceApp" TEXT,
    "mood" TEXT,
    "energy" INTEGER,
    "dayKey" TEXT NOT NULL,
    "rawMeta" TEXT,
    "isDone" BOOLEAN NOT NULL DEFAULT false,
    "doneAt" DATETIME
);
INSERT INTO "new_Entry" ("content", "createdAt", "dayKey", "energy", "id", "mood", "rawMeta", "sourceApp", "title", "type", "updatedAt", "url") SELECT "content", "createdAt", "dayKey", "energy", "id", "mood", "rawMeta", "sourceApp", "title", "type", "updatedAt", "url" FROM "Entry";
DROP TABLE "Entry";
ALTER TABLE "new_Entry" RENAME TO "Entry";
CREATE INDEX "Entry_dayKey_idx" ON "Entry"("dayKey");
CREATE INDEX "Entry_type_isDone_idx" ON "Entry"("type", "isDone");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

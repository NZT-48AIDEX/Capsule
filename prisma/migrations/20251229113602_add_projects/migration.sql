-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "color" TEXT,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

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
    "weekKey" TEXT,
    "rawMeta" TEXT,
    "isDone" BOOLEAN NOT NULL DEFAULT false,
    "doneAt" DATETIME,
    "projectId" TEXT,
    CONSTRAINT "Entry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Entry" ("content", "createdAt", "dayKey", "doneAt", "energy", "id", "isDone", "mood", "rawMeta", "sourceApp", "title", "type", "updatedAt", "url", "weekKey") SELECT "content", "createdAt", "dayKey", "doneAt", "energy", "id", "isDone", "mood", "rawMeta", "sourceApp", "title", "type", "updatedAt", "url", "weekKey" FROM "Entry";
DROP TABLE "Entry";
ALTER TABLE "new_Entry" RENAME TO "Entry";
CREATE INDEX "Entry_dayKey_idx" ON "Entry"("dayKey");
CREATE INDEX "Entry_weekKey_idx" ON "Entry"("weekKey");
CREATE INDEX "Entry_type_isDone_idx" ON "Entry"("type", "isDone");
CREATE INDEX "Entry_projectId_idx" ON "Entry"("projectId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "Project_name_key" ON "Project"("name");

-- CreateIndex
CREATE INDEX "Project_name_idx" ON "Project"("name");

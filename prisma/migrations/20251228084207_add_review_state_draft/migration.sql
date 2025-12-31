-- CreateTable
CREATE TABLE "ReviewState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "dayKey" TEXT NOT NULL,
    "reviewedDayKey" TEXT NOT NULL,
    "mattered" TEXT NOT NULL DEFAULT '',
    "unresolved" TEXT NOT NULL DEFAULT '',
    "next" TEXT NOT NULL DEFAULT '',
    "linkedEntryIds" TEXT NOT NULL,
    "updatedAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "ReviewState_dayKey_idx" ON "ReviewState"("dayKey");

-- CreateIndex
CREATE INDEX "ReviewState_reviewedDayKey_idx" ON "ReviewState"("reviewedDayKey");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewState_dayKey_reviewedDayKey_key" ON "ReviewState"("dayKey", "reviewedDayKey");

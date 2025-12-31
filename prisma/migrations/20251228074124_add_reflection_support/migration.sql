-- CreateTable
CREATE TABLE "ReflectionLink" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "reflectionId" TEXT NOT NULL,
    "entryId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ReflectionLink_reflectionId_fkey" FOREIGN KEY ("reflectionId") REFERENCES "Entry" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ReflectionLink_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "Entry" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "ReflectionLink_reflectionId_idx" ON "ReflectionLink"("reflectionId");

-- CreateIndex
CREATE INDEX "ReflectionLink_entryId_idx" ON "ReflectionLink"("entryId");

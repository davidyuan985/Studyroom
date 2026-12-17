-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_StudioArtifact" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "courseId" TEXT,
    "resourceId" TEXT,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL DEFAULT '{}',
    "progress" TEXT NOT NULL DEFAULT '{}',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "StudioArtifact_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "StudioArtifact_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "StudioArtifact_resourceId_fkey" FOREIGN KEY ("resourceId") REFERENCES "Resource" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_StudioArtifact" ("content", "courseId", "createdAt", "id", "resourceId", "title", "type", "updatedAt", "userId") SELECT "content", "courseId", "createdAt", "id", "resourceId", "title", "type", "updatedAt", "userId" FROM "StudioArtifact";
DROP TABLE "StudioArtifact";
ALTER TABLE "new_StudioArtifact" RENAME TO "StudioArtifact";
CREATE INDEX "StudioArtifact_userId_idx" ON "StudioArtifact"("userId");
CREATE INDEX "StudioArtifact_resourceId_idx" ON "StudioArtifact"("resourceId");
CREATE INDEX "StudioArtifact_courseId_idx" ON "StudioArtifact"("courseId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

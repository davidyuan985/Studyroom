import type { StudioArtifact } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import {
  generateStudioContent,
  type StudioGenerationResult,
} from "@/lib/ai/studio";
import {
  getArtifactTitle,
  normalizeProgress,
  parseArtifactContent,
  type AiGeneratableType,
  type StudioContent,
  type StudioProgress,
  type StudioType,
} from "@/lib/ai/schemas";

export const MIN_STUDIO_TEXT_LENGTH = 20;

export type StudioResourceInput = {
  id: string;
  title: string;
  extractedText: string;
  courseId: string | null;
};

export type SerializedArtifact = {
  id: string;
  userId: string;
  courseId: string | null;
  resourceId: string | null;
  type: StudioType;
  title: string;
  content: StudioContent | null;
  progress: StudioProgress;
  createdAt: string;
  updatedAt: string;
};

export function serializeArtifact(artifact: StudioArtifact): SerializedArtifact {
  let content: StudioContent | null = null;
  try {
    content = parseArtifactContent(artifact.type as StudioType, artifact.content);
  } catch {
    content = null;
  }

  let progress: StudioProgress = {};
  try {
    const rawProgress: unknown = JSON.parse(artifact.progress || "{}");
    progress = normalizeProgress(artifact.type as StudioType, rawProgress);
  } catch {
    progress = {};
  }

  return {
    id: artifact.id,
    userId: artifact.userId,
    courseId: artifact.courseId,
    resourceId: artifact.resourceId,
    type: artifact.type as StudioType,
    title: artifact.title,
    content,
    progress,
    createdAt: artifact.createdAt.toISOString(),
    updatedAt: artifact.updatedAt.toISOString(),
  };
}

export function hasEnoughTextForGeneration(text: string): boolean {
  return text.replace(/\s+/g, "").trim().length >= MIN_STUDIO_TEXT_LENGTH;
}

export async function getOrCreateNoteArtifact(
  userId: string,
  resource: StudioResourceInput,
): Promise<StudioArtifact> {
  const existing = await prisma.studioArtifact.findFirst({
    where: { userId, resourceId: resource.id, type: "NOTES" },
  });
  if (existing) return existing;

  return prisma.studioArtifact.create({
    data: {
      userId,
      resourceId: resource.id,
      courseId: resource.courseId,
      type: "NOTES",
      title: getArtifactTitle(resource.title, "NOTES"),
      content: JSON.stringify({ text: "" }),
      progress: "{}",
    },
  });
}

export async function generateAndSaveArtifact(
  userId: string,
  resource: StudioResourceInput,
  type: AiGeneratableType,
): Promise<{
  artifact: SerializedArtifact;
  mode: StudioGenerationResult["mode"];
  notice?: string;
}> {
  const result = await generateStudioContent({
    resourceId: resource.id,
    resourceTitle: resource.title,
    text: resource.extractedText,
    type,
    userId,
  });

  const title = getArtifactTitle(resource.title, type);
  const content = JSON.stringify(result.content);
  const existing = await prisma.studioArtifact.findFirst({
    where: { userId, resourceId: resource.id, type },
  });

  const saved = existing
    ? await prisma.studioArtifact.update({
        where: { id: existing.id },
        data: {
          title,
          content,
          progress: "{}",
          courseId: resource.courseId,
        },
      })
    : await prisma.studioArtifact.create({
        data: {
          userId,
          resourceId: resource.id,
          courseId: resource.courseId,
          type,
          title,
          content,
          progress: "{}",
        },
      });

  return {
    artifact: serializeArtifact(saved),
    mode: result.mode,
    ...(result.notice ? { notice: result.notice } : {}),
  };
}



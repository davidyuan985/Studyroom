import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import {
  ArtifactValidationError,
  normalizeProgress,
  validateArtifactContent,
  type StudioType,
} from "@/lib/ai/schemas";
import { prisma } from "@/lib/prisma";
import { serializeArtifact } from "@/lib/studio/service";

export const runtime = "nodejs";

async function loadOwnedArtifact(id: string, userId: string) {
  const artifact = await prisma.studioArtifact.findUnique({ where: { id } });
  if (!artifact) throw new ApiError(404, "学习产物不存在");
  if (artifact.userId !== userId) throw new ApiError(403, "无权访问该学习产物");
  return artifact;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const artifact = await loadOwnedArtifact(id, user.id);
    return json({ artifact: serializeArtifact(artifact) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const artifact = await loadOwnedArtifact(id, user.id);

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const record = body as Record<string, unknown>;
    const hasContent = Object.prototype.hasOwnProperty.call(record, "content");
    const hasProgress = Object.prototype.hasOwnProperty.call(record, "progress");
    if (!hasContent && !hasProgress) {
      throw new ApiError(400, "没有可更新的内容");
    }

    const type = artifact.type as StudioType;
    const data: { content?: string; progress?: string } = {};

    if (hasContent) {
      try {
        const normalized = validateArtifactContent(type, record.content);
        data.content = JSON.stringify(normalized);
      } catch (error) {
        if (error instanceof ArtifactValidationError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    if (hasProgress) {
      try {
        const normalized = normalizeProgress(type, record.progress);
        data.progress = JSON.stringify(normalized);
      } catch (error) {
        if (error instanceof ArtifactValidationError) {
          throw new ApiError(400, error.message);
        }
        throw error;
      }
    }

    const updated = await prisma.studioArtifact.update({
      where: { id: artifact.id },
      data,
    });

    return json({ artifact: serializeArtifact(updated) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const artifact = await loadOwnedArtifact(id, user.id);
    await prisma.studioArtifact.delete({ where: { id: artifact.id } });
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

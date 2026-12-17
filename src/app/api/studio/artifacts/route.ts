import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { isStudioType, type StudioType } from "@/lib/ai/schemas";
import { prisma } from "@/lib/prisma";
import {
  generateAndSaveArtifact,
  getOrCreateNoteArtifact,
  hasEnoughTextForGeneration,
  serializeArtifact,
} from "@/lib/studio/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const resourceId = searchParams.get("resourceId")?.trim() || undefined;
    const rawType = searchParams.get("type")?.trim() || undefined;
    let type: StudioType | undefined;
    if (rawType) {
      if (!isStudioType(rawType)) throw new ApiError(400, "学习产物类型不正确");
      type = rawType;
    }

    const artifacts = await prisma.studioArtifact.findMany({
      where: {
        userId: user.id,
        ...(resourceId ? { resourceId } : {}),
        ...(type ? { type } : {}),
      },
      orderBy: { updatedAt: "desc" },
    });

    return json({ artifacts: artifacts.map(serializeArtifact) });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const record = body as Record<string, unknown>;
    const resourceId = typeof record.resourceId === "string" ? record.resourceId.trim() : "";
    if (!resourceId) throw new ApiError(400, "请选择资料");
    if (!isStudioType(record.type)) {
      throw new ApiError(400, "学习产物类型不正确");
    }
    const type = record.type;

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, title: true, extractedText: true, courseId: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");

    if (type === "NOTES") {
      const artifact = await getOrCreateNoteArtifact(user.id, resource);
      return json({ artifact: serializeArtifact(artifact) });
    }

    if (!hasEnoughTextForGeneration(resource.extractedText)) {
      throw new ApiError(400, "该资料正文内容不足，暂无法生成学习产物");
    }

    const result = await generateAndSaveArtifact(user.id, resource, type);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import {
  AI_GENERATABLE_TYPES,
  isAiGeneratableType,
  type AiGeneratableType,
} from "@/lib/ai/schemas";
import { prisma } from "@/lib/prisma";
import {
  generateAndSaveArtifact,
  hasEnoughTextForGeneration,
} from "@/lib/studio/service";

export const runtime = "nodejs";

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

    let types: AiGeneratableType[] = [...AI_GENERATABLE_TYPES];
    if (record.types !== undefined) {
      if (!Array.isArray(record.types) || record.types.length === 0) {
        throw new ApiError(400, "请选择有效的学习产物类型");
      }
      const valid = record.types.filter(isAiGeneratableType);
      if (valid.length === 0) {
        throw new ApiError(400, "请选择有效的学习产物类型");
      }
      types = [...new Set(valid)];
    }

    const resource = await prisma.resource.findUnique({
      where: { id: resourceId },
      select: { id: true, title: true, extractedText: true, courseId: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");
    if (!hasEnoughTextForGeneration(resource.extractedText)) {
      throw new ApiError(400, "该资料正文内容不足，暂无法生成学习产物");
    }

    const results: Array<
      | {
          type: AiGeneratableType;
          ok: true;
          artifact: Awaited<ReturnType<typeof generateAndSaveArtifact>>["artifact"];
          mode: "online" | "offline";
          notice?: string;
        }
      | { type: AiGeneratableType; ok: false; error: string }
    > = [];

    for (const type of types) {
      try {
        const result = await generateAndSaveArtifact(user.id, resource, type);
        results.push({ type, ok: true, ...result });
      } catch (error) {
        console.error(`[api/studio/batch] 生成 ${type} 失败`, error);
        results.push({ type, ok: false, error: "生成失败，请稍后重试" });
      }
    }

    return json({ results });
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getAiConfig } from "@/lib/ai/provider";
import { answerQuestion, type QaHistoryItem } from "@/lib/ai/qa";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

function parseHistory(raw: unknown): QaHistoryItem[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const items: QaHistoryItem[] = [];
  for (const item of raw) {
    if (typeof item !== "object" || item === null) continue;
    const record = item as Record<string, unknown>;
    if (record.role !== "user" && record.role !== "assistant") continue;
    if (typeof record.content !== "string" || !record.content.trim()) continue;
    items.push({
      role: record.role,
      content: record.content.trim().slice(0, 1500),
    });
  }
  return items.slice(-6);
}

function parseCurrentPage(raw: unknown, pageCount: number): number | undefined {
  if (typeof raw !== "number" || !Number.isInteger(raw) || raw < 1) return undefined;
  return Math.min(raw, Math.max(1, pageCount));
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;

    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const record = body as Record<string, unknown>;
    const config = getAiConfig();
    const question = typeof record.question === "string" ? record.question.trim() : "";
    if (!question) throw new ApiError(400, "请输入问题");
    if (question.length > config.maxQuestionChars) {
      throw new ApiError(400, `问题不能超过 ${config.maxQuestionChars} 个字`);
    }

    const resource = await prisma.resource.findUnique({
      where: { id },
      select: { id: true, title: true, extractedText: true, pageCount: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");
    if (!resource.extractedText.trim()) {
      throw new ApiError(400, "该资料暂无可用于问答的正文内容");
    }

    const pageCount = Math.max(1, resource.pageCount ?? 1);
    const result = await answerQuestion({
      resourceTitle: resource.title,
      text: resource.extractedText,
      question,
      history: parseHistory(record.history),
      userId: user.id,
      currentPage: parseCurrentPage(record.currentPage, pageCount),
      pageCount,
    });

    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

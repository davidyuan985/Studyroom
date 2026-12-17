import { ApiError } from "@/lib/library/http";

export const TOPIC_TYPES = ["DISCUSSION", "RESOURCE_REQUEST"] as const;
export type TopicTypeValue = (typeof TOPIC_TYPES)[number];

export const TOPIC_TYPE_LABELS: Record<TopicTypeValue, string> = {
  DISCUSSION: "学习话题",
  RESOURCE_REQUEST: "求资料",
};

export const MAX_TOPIC_TITLE = 80;
export const MAX_TOPIC_CONTENT = 5000;
export const MAX_COMMENT_CONTENT = 2000;
export const MAX_TOPIC_TAGS = 8;
export const MAX_TAG_LENGTH = 20;
export const MAX_RECOMMENDED_RESOURCES = 3;
export const COMMUNITY_PAGE_SIZE = 10;
export const COMMUNITY_MAX_PAGE_SIZE = 30;

export function isTopicType(value: unknown): value is TopicTypeValue {
  return typeof value === "string" && (TOPIC_TYPES as readonly string[]).includes(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseTagsInput(raw: unknown): string[] {
  let source: string[] = [];
  if (raw === undefined || raw === null) source = [];
  else if (typeof raw === "string") source = raw.split(/[,，]/);
  else if (Array.isArray(raw)) {
    source = raw.filter((item): item is string => typeof item === "string");
  } else {
    throw new ApiError(400, "标签格式不正确");
  }

  const tags: string[] = [];
  const seen = new Set<string>();
  for (const item of source) {
    const tag = item.replace(/\s+/g, " ").trim();
    if (!tag) continue;
    if (tag.length > MAX_TAG_LENGTH) {
      throw new ApiError(400, `单个标签不能超过 ${MAX_TAG_LENGTH} 个字`);
    }
    if (seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length > MAX_TOPIC_TAGS) {
      throw new ApiError(400, `标签最多 ${MAX_TOPIC_TAGS} 个`);
    }
  }
  return tags;
}

export type CreateTopicInput = {
  type: TopicTypeValue;
  title: string;
  content: string;
  tags: string[];
  courseId: string | null;
};

export function parseCreateTopicBody(body: unknown): CreateTopicInput {
  if (!isRecord(body)) throw new ApiError(400, "请求参数不正确");

  const typeRaw = typeof body.type === "string" ? body.type.trim().toUpperCase() : "DISCUSSION";
  if (!isTopicType(typeRaw)) throw new ApiError(400, "话题类型不正确");
  const type = typeRaw;

  const title = typeof body.title === "string" ? body.title.trim() : "";
  if (!title) throw new ApiError(400, "请输入话题标题");
  if (title.length > MAX_TOPIC_TITLE) {
    throw new ApiError(400, `标题不能超过 ${MAX_TOPIC_TITLE} 个字`);
  }

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content) throw new ApiError(400, "请输入话题正文");
  if (content.length > MAX_TOPIC_CONTENT) {
    throw new ApiError(400, `正文不能超过 ${MAX_TOPIC_CONTENT} 个字`);
  }

  const tags = parseTagsInput(body.tags);
  const courseId =
    typeof body.courseId === "string" && body.courseId.trim()
      ? body.courseId.trim()
      : null;

  return { type, title, content, tags, courseId };
}

export type CreateCommentInput = {
  content: string;
  parentId: string | null;
  resourceIds: string[];
};

export function parseCreateCommentBody(body: unknown): CreateCommentInput {
  if (!isRecord(body)) throw new ApiError(400, "请求参数不正确");

  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (!content) throw new ApiError(400, "请输入回复内容");
  if (content.length > MAX_COMMENT_CONTENT) {
    throw new ApiError(400, `回复内容不能超过 ${MAX_COMMENT_CONTENT} 个字`);
  }

  const parentId =
    typeof body.parentId === "string" && body.parentId.trim()
      ? body.parentId.trim()
      : null;

  const rawIds = body.resourceIds;
  const resourceIds: string[] = [];
  if (rawIds !== undefined && rawIds !== null) {
    if (!Array.isArray(rawIds)) throw new ApiError(400, "推荐资料格式不正确");
    const seen = new Set<string>();
    for (const item of rawIds) {
      if (typeof item !== "string" || !item.trim()) continue;
      const id = item.trim();
      if (seen.has(id)) continue;
      seen.add(id);
      resourceIds.push(id);
    }
    if (resourceIds.length > MAX_RECOMMENDED_RESOURCES) {
      throw new ApiError(400, `每条回复最多推荐 ${MAX_RECOMMENDED_RESOURCES} 份资料`);
    }
  }

  return { content, parentId, resourceIds };
}

export function parseResolvedBody(body: unknown): boolean {
  if (!isRecord(body) || typeof body.resolved !== "boolean") {
    throw new ApiError(400, "请提供有效的解决状态");
  }
  return body.resolved;
}

export function parseTopicListQuery(url: URL): {
  type?: TopicTypeValue;
  q?: string;
  page: number;
  pageSize: number;
} {
  const { searchParams } = url;
  const rawType = searchParams.get("type")?.trim().toUpperCase() ?? "";
  let type: TopicTypeValue | undefined;
  if (rawType) {
    if (!isTopicType(rawType)) throw new ApiError(400, "话题类型不正确");
    type = rawType;
  }
  const q = searchParams.get("q")?.trim().slice(0, 60) || undefined;
  const rawPage = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;
  const rawPageSize = Number.parseInt(
    searchParams.get("pageSize") ?? String(COMMUNITY_PAGE_SIZE),
    10,
  );
  const pageSize = Number.isFinite(rawPageSize)
    ? Math.min(COMMUNITY_MAX_PAGE_SIZE, Math.max(1, rawPageSize))
    : COMMUNITY_PAGE_SIZE;
  return { type, q, page, pageSize };
}

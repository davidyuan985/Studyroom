import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/library/http";
import { extractMentionUsernames, excerptText } from "./mentions";
import {
  COMMUNITY_PAGE_SIZE,
  MAX_TOPIC_TAGS,
  type CreateCommentInput,
  type CreateTopicInput,
  type TopicTypeValue,
} from "./validation";

const AUTHOR_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

const RESOURCE_CARD_SELECT = {
  id: true,
  title: true,
  format: true,
  materialType: true,
  category: true,
} as const;

const TOPIC_LIST_INCLUDE = {
  user: { select: AUTHOR_SELECT },
  course: { select: { id: true, title: true } },
  _count: { select: { comments: true } },
} satisfies Prisma.TopicInclude;

const COMMENT_INCLUDE = {
  user: { select: AUTHOR_SELECT },
  replyToUser: { select: AUTHOR_SELECT },
  resources: {
    include: { resource: { select: RESOURCE_CARD_SELECT } },
  },
} satisfies Prisma.CommentInclude;

const TOPIC_DETAIL_INCLUDE = {
  user: { select: AUTHOR_SELECT },
  course: { select: { id: true, title: true } },
  comments: {
    include: COMMENT_INCLUDE,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  },
} satisfies Prisma.TopicInclude;

type TopicListRow = Prisma.TopicGetPayload<{ include: typeof TOPIC_LIST_INCLUDE }>;
type TopicDetailRow = Prisma.TopicGetPayload<{ include: typeof TOPIC_DETAIL_INCLUDE }>;
type CommentRow = Prisma.CommentGetPayload<{ include: typeof COMMENT_INCLUDE }>;

export type CommunityAuthor = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type RecommendedResourceCard = {
  id: string;
  title: string;
  format: string;
  materialType: string;
  category: string;
};

export type SerializedComment = {
  id: string;
  topicId: string;
  parentId: string | null;
  replyToUserId: string | null;
  content: string;
  createdAt: string;
  author: CommunityAuthor;
  replyToUser: CommunityAuthor | null;
  resources: RecommendedResourceCard[];
  replies: SerializedComment[];
};

export type SerializedTopicSummary = {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  tags: string[];
  type: TopicTypeValue;
  resolved: boolean;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: CommunityAuthor;
  course: { id: string; title: string } | null;
  commentCount: number;
};

export type SerializedTopicDetail = Omit<SerializedTopicSummary, "commentCount"> & {
  comments: SerializedComment[];
  commentCount: number;
};

function parseStoredTags(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, MAX_TOPIC_TAGS);
  } catch {
    return [];
  }
}

function serializeTopicSummary(row: TopicListRow): SerializedTopicSummary {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    excerpt: excerptText(row.content, 140),
    tags: parseStoredTags(row.tags),
    type: row.type as TopicTypeValue,
    resolved: row.resolved,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: row.user,
    course: row.course,
    commentCount: row._count.comments,
  };
}

function serializeCommentRow(row: CommentRow): SerializedComment {
  return {
    id: row.id,
    topicId: row.topicId,
    parentId: row.parentId,
    replyToUserId: row.replyToUserId,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    author: row.user,
    replyToUser: row.replyToUser,
    resources: row.resources.map((item) => ({
      id: item.resource.id,
      title: item.resource.title,
      format: item.resource.format,
      materialType: item.resource.materialType,
      category: item.resource.category,
    })),
    replies: [],
  };
}

export async function listTopics(options: {
  type?: TopicTypeValue;
  q?: string;
  page?: number;
  pageSize?: number;
}): Promise<{
  items: SerializedTopicSummary[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.max(1, Math.min(30, options.pageSize ?? COMMUNITY_PAGE_SIZE));
  const where: Prisma.TopicWhereInput = {};
  if (options.type) where.type = options.type;
  const keyword = options.q?.trim();
  if (keyword) {
    where.OR = [
      { title: { contains: keyword } },
      { content: { contains: keyword } },
      { tags: { contains: keyword } },
    ];
  }

  const [total, rows] = await prisma.$transaction([
    prisma.topic.count({ where }),
    prisma.topic.findMany({
      where,
      include: TOPIC_LIST_INCLUDE,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map(serializeTopicSummary),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export async function getTopicDetail(topicId: string): Promise<SerializedTopicDetail | null> {
  const row: TopicDetailRow | null = await prisma.topic.findUnique({
    where: { id: topicId },
    include: TOPIC_DETAIL_INCLUDE,
  });
  if (!row) return null;

  const repliesByParent = new Map<string, CommentRow[]>();
  for (const comment of row.comments) {
    if (!comment.parentId) continue;
    const list = repliesByParent.get(comment.parentId) ?? [];
    list.push(comment);
    repliesByParent.set(comment.parentId, list);
  }

  const comments = row.comments
    .filter((comment) => !comment.parentId)
    .map((top) => ({
      ...serializeCommentRow(top),
      replies: (repliesByParent.get(top.id) ?? []).map(serializeCommentRow),
    }));

  const base = serializeTopicSummary({
    ...row,
    _count: { comments: row.comments.length },
  });

  return {
    ...base,
    comments,
    commentCount: row.comments.length,
  };
}

export async function createTopic(
  userId: string,
  input: CreateTopicInput,
): Promise<SerializedTopicSummary> {
  if (input.courseId) {
    const course = await prisma.course.findUnique({
      where: { id: input.courseId },
      select: { id: true },
    });
    if (!course) throw new ApiError(400, "所属课程不存在");
  }

  const created = await prisma.topic.create({
    data: {
      userId,
      courseId: input.courseId,
      type: input.type,
      title: input.title,
      content: input.content,
      tags: JSON.stringify(input.tags),
    },
    include: TOPIC_LIST_INCLUDE,
  });
  return serializeTopicSummary(created);
}

export async function createComment(
  userId: string,
  topicId: string,
  input: CreateCommentInput,
): Promise<SerializedComment> {
  const actor = await prisma.user.findUnique({
    where: { id: userId },
    select: AUTHOR_SELECT,
  });
  if (!actor) throw new ApiError(401, "请先登录");

  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { id: true, title: true },
  });
  if (!topic) throw new ApiError(404, "话题不存在");

  let parentId: string | null = null;
  let replyToUserId: string | null = null;
  if (input.parentId) {
    const target = await prisma.comment.findUnique({
      where: { id: input.parentId },
      select: { id: true, topicId: true, parentId: true, userId: true },
    });
    if (!target || target.topicId !== topicId) {
      throw new ApiError(400, "回复的评论不存在");
    }
    if (target.parentId) {
      parentId = target.parentId;
      replyToUserId = target.userId;
    } else {
      parentId = target.id;
      replyToUserId = target.userId;
    }
  }

  if (input.resourceIds.length > 0) {
    const found = await prisma.resource.findMany({
      where: { id: { in: input.resourceIds } },
      select: { id: true },
    });
    if (found.length !== input.resourceIds.length) {
      throw new ApiError(400, "推荐的资料不存在");
    }
  }

  const mentionNames = extractMentionUsernames(input.content).filter(
    (name) => name !== actor.username.toLowerCase(),
  );
  const mentionedUsers =
    mentionNames.length > 0
      ? await prisma.user.findMany({
          where: { username: { in: mentionNames }, NOT: { id: userId } },
          select: { id: true, username: true },
        })
      : [];

  const createdId = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        topicId,
        userId,
        content: input.content,
        parentId,
        replyToUserId,
      },
    });

    for (const resourceId of input.resourceIds) {
      await tx.commentResource.create({
        data: { commentId: comment.id, resourceId },
      });
    }

    for (const target of mentionedUsers) {
      await tx.notification.create({
        data: {
          userId: target.id,
          actorId: userId,
          type: "MENTION",
          topicId,
          commentId: comment.id,
          title: `${actor.displayName} 在话题中提到了你`,
          content: `${actor.displayName} 在「${excerptText(topic.title, 40)}」中提到了你：${excerptText(input.content, 120)}`,
        },
      });
    }

    return comment.id;
  });

  const created = await prisma.comment.findUniqueOrThrow({
    where: { id: createdId },
    include: COMMENT_INCLUDE,
  });
  return serializeCommentRow(created);
}

export async function setTopicResolved(
  topicId: string,
  userId: string,
  resolved: boolean,
): Promise<{ id: string; resolved: boolean; resolvedAt: string | null }> {
  const topic = await prisma.topic.findUnique({
    where: { id: topicId },
    select: { id: true, userId: true },
  });
  if (!topic) throw new ApiError(404, "话题不存在");
  if (topic.userId !== userId) {
    throw new ApiError(403, "只有话题作者可以标记解决状态");
  }
  const updated = await prisma.topic.update({
    where: { id: topicId },
    data: {
      resolved,
      resolvedAt: resolved ? new Date() : null,
    },
    select: { id: true, resolved: true, resolvedAt: true },
  });
  return {
    id: updated.id,
    resolved: updated.resolved,
    resolvedAt: updated.resolvedAt ? updated.resolvedAt.toISOString() : null,
  };
}

export type SerializedNotification = {
  id: string;
  type: string;
  title: string;
  content: string;
  topicId: string | null;
  topicTitle: string | null;
  commentId: string | null;
  readAt: string | null;
  createdAt: string;
  actor: CommunityAuthor;
};

export async function listNotifications(userId: string): Promise<{
  items: SerializedNotification[];
  unreadCount: number;
}> {
  const [rows, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: 60,
      include: {
        actor: { select: AUTHOR_SELECT },
        topic: { select: { title: true } },
      },
    }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      content: row.content,
      topicId: row.topicId,
      topicTitle: row.topic?.title ?? null,
      commentId: row.commentId,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      createdAt: row.createdAt.toISOString(),
      actor: row.actor,
    })),
    unreadCount,
  };
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markNotificationRead(
  notificationId: string,
  userId: string,
): Promise<{ id: string; readAt: string }> {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
    select: { id: true, userId: true, readAt: true },
  });
  if (!notification) throw new ApiError(404, "通知不存在");
  if (notification.userId !== userId) throw new ApiError(403, "无权操作该通知");
  if (notification.readAt) {
    return { id: notification.id, readAt: notification.readAt.toISOString() };
  }
  const updated = await prisma.notification.update({
    where: { id: notification.id },
    data: { readAt: new Date() },
    select: { id: true, readAt: true },
  });
  return {
    id: updated.id,
    readAt: (updated.readAt ?? new Date()).toISOString(),
  };
}

export async function markAllNotificationsRead(
  userId: string,
): Promise<{ updated: number }> {
  const result = await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return { updated: result.count };
}

export type SerializedAnnouncement = {
  id: string;
  title: string;
  content: string;
  type: string;
  createdAt: string;
};

export async function listActiveAnnouncements(limit = 2): Promise<SerializedAnnouncement[]> {
  const rows = await prisma.announcement.findMany({
    where: { active: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: Math.max(1, Math.min(5, limit)),
  });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    content: row.content,
    type: row.type,
    createdAt: row.createdAt.toISOString(),
  }));
}

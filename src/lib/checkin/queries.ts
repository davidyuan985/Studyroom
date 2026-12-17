import type { Prisma } from "@/generated/prisma/client";
import type { CheckInVisibility } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/library/http";
import {
  diffDateStrings,
  getBeijingDateString,
  isValidMonthString,
  shiftDateString,
} from "./date";

const CHECKIN_AUTHOR_SELECT = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} as const;

const CHECKIN_INCLUDE = {
  user: { select: CHECKIN_AUTHOR_SELECT },
} satisfies Prisma.CheckInInclude;

type CheckInRow = Prisma.CheckInGetPayload<{ include: typeof CHECKIN_INCLUDE }>;

export type SerializedCheckin = {
  id: string;
  date: string;
  minutes: number;
  note: string;
  visibility: CheckInVisibility;
  hasImage: boolean;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    username: string;
    displayName: string;
    avatarUrl: string | null;
  };
};

export function serializeCheckin(row: CheckInRow): SerializedCheckin {
  const hasImage = Boolean(row.imagePath);
  return {
    id: row.id,
    date: row.date,
    minutes: row.minutes,
    note: row.note ?? "",
    visibility: row.visibility,
    hasImage,
    imageUrl: hasImage ? `/api/checkins/${row.id}/image` : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: row.user,
  };
}

function parseMonthFilter(month: string | null | undefined): string | undefined {
  if (!month) return undefined;
  if (!isValidMonthString(month)) throw new ApiError(400, "月份格式不正确");
  return month;
}

export async function getTodayCheckin(userId: string): Promise<SerializedCheckin | null> {
  const date = getBeijingDateString();
  const row = await prisma.checkIn.findUnique({
    where: { userId_date: { userId, date } },
    include: CHECKIN_INCLUDE,
  });
  return row ? serializeCheckin(row) : null;
}

export async function listMyCheckins(
  userId: string,
  options: { month?: string | null; limit?: number } = {},
): Promise<SerializedCheckin[]> {
  const month = parseMonthFilter(options.month);
  const rows = await prisma.checkIn.findMany({
    where: {
      userId,
      ...(month ? { date: { startsWith: month } } : {}),
    },
    include: CHECKIN_INCLUDE,
    orderBy: [{ date: "desc" }, { id: "desc" }],
    take: Math.max(1, Math.min(120, options.limit ?? 60)),
  });
  return rows.map(serializeCheckin);
}

export async function listPublicCheckins(options: {
  month?: string | null;
  limit?: number;
} = {}): Promise<SerializedCheckin[]> {
  const month = parseMonthFilter(options.month);
  const rows = await prisma.checkIn.findMany({
    where: {
      visibility: "PUBLIC",
      ...(month ? { date: { startsWith: month } } : {}),
    },
    include: CHECKIN_INCLUDE,
    orderBy: [{ date: "desc" }, { updatedAt: "desc" }, { id: "desc" }],
    take: Math.max(1, Math.min(60, options.limit ?? 24)),
  });
  return rows.map(serializeCheckin);
}

export async function getCheckinForViewer(
  checkinId: string,
  viewerId: string,
): Promise<SerializedCheckin> {
  const row = await prisma.checkIn.findUnique({
    where: { id: checkinId },
    include: CHECKIN_INCLUDE,
  });
  if (!row) throw new ApiError(404, "打卡记录不存在");
  if (row.visibility === "PRIVATE" && row.userId !== viewerId) {
    throw new ApiError(404, "打卡记录不存在");
  }
  return serializeCheckin(row);
}

export async function getCheckinImageForViewer(
  checkinId: string,
  viewerId: string,
): Promise<{ imagePath: string; imageMime: string }> {
  const row = await prisma.checkIn.findUnique({
    where: { id: checkinId },
    select: {
      id: true,
      userId: true,
      visibility: true,
      imagePath: true,
      imageMime: true,
    },
  });
  if (!row) throw new ApiError(404, "打卡记录不存在");
  if (row.visibility === "PRIVATE" && row.userId !== viewerId) {
    throw new ApiError(403, "这是一条仅自己可见的打卡记录");
  }
  if (!row.imagePath) throw new ApiError(404, "这条打卡没有上传图片");
  return {
    imagePath: row.imagePath,
    imageMime: row.imageMime ?? "image/jpeg",
  };
}

export async function getCheckinSummary(userId: string): Promise<{
  totalCount: number;
  totalMinutes: number;
  currentStreak: number;
}> {
  const rows = await prisma.checkIn.findMany({
    where: { userId },
    select: { date: true, minutes: true },
    orderBy: { date: "desc" },
  });
  const totalCount = rows.length;
  const totalMinutes = rows.reduce((sum, row) => sum + row.minutes, 0);
  const dateSet = new Set(rows.map((row) => row.date));
  const today = getBeijingDateString();
  const yesterday = shiftDateString(today, -1);
  let cursor: string | null = null;
  if (dateSet.has(today)) cursor = today;
  else if (dateSet.has(yesterday)) cursor = yesterday;

  let currentStreak = 0;
  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    const previous = shiftDateString(cursor, -1);
    if (diffDateStrings(previous, cursor) !== 1) break;
    cursor = previous;
  }

  return { totalCount, totalMinutes, currentStreak };
}

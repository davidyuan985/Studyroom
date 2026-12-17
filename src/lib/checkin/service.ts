import { prisma } from "@/lib/prisma";
import { ApiError } from "@/lib/library/http";
import { getBeijingDateString } from "./date";
import { serializeCheckin, type SerializedCheckin } from "./queries";
import {
  removeCheckinImageBestEffort,
  saveCheckinImage,
  validateCheckinImage,
} from "./upload";

export const MAX_CHECKIN_NOTE_LENGTH = 2000;
export const MAX_CHECKIN_MINUTES = 1440;

export type CheckinRawInput = {
  note?: unknown;
  minutes?: unknown;
  visibility?: unknown;
  image?: File | null;
  removeImage?: boolean;
};

export type CheckinVisibilityValue = "PUBLIC" | "PRIVATE";

function parseVisibility(raw: unknown): CheckinVisibilityValue | undefined {
  if (raw === undefined || raw === null || raw === "") return undefined;
  if (typeof raw !== "string") throw new ApiError(400, "打卡可见范围不正确");
  const value = raw.trim().toUpperCase();
  if (value !== "PUBLIC" && value !== "PRIVATE") {
    throw new ApiError(400, "打卡可见范围不正确");
  }
  return value;
}

function parseMinutes(raw: unknown): number | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === "string" && !raw.trim()) return undefined;
  const value = typeof raw === "number" ? raw : Number(raw);
  if (
    !Number.isFinite(value) ||
    !Number.isInteger(value) ||
    value < 0 ||
    value > MAX_CHECKIN_MINUTES
  ) {
    throw new ApiError(
      400,
      `学习时长需为 0–${MAX_CHECKIN_MINUTES} 之间的整数分钟`,
    );
  }
  return value;
}

function parseNote(raw: unknown): string {
  if (raw === undefined || raw === null) return "";
  if (typeof raw !== "string") throw new ApiError(400, "学习心得格式不正确");
  const note = raw.trim();
  if (note.length > MAX_CHECKIN_NOTE_LENGTH) {
    throw new ApiError(400, `学习心得不能超过 ${MAX_CHECKIN_NOTE_LENGTH} 个字`);
  }
  return note;
}

export async function upsertTodayCheckin(
  userId: string,
  input: CheckinRawInput,
): Promise<SerializedCheckin> {
  const today = getBeijingDateString();
  const note = parseNote(input.note);
  const minutesInput = parseMinutes(input.minutes);
  const visibilityInput = parseVisibility(input.visibility);

  const existing = await prisma.checkIn.findUnique({
    where: { userId_date: { userId, date: today } },
    select: { id: true, imagePath: true, imageMime: true, minutes: true, visibility: true },
  });

  let savedImage: { storagePath: string; mimeType: string } | null = null;
  if (input.image) {
    const validated = await validateCheckinImage(input.image);
    savedImage = await saveCheckinImage(userId, today, validated);
  }

  const removeImage = Boolean(input.removeImage);
  const imagePath = savedImage
    ? savedImage.storagePath
    : removeImage
      ? null
      : (existing?.imagePath ?? null);
  const imageMime = savedImage
    ? savedImage.mimeType
    : removeImage
      ? null
      : (existing?.imageMime ?? null);

  if (!note && !imagePath) {
    if (savedImage) {
      await removeCheckinImageBestEffort(savedImage.storagePath);
    }
    throw new ApiError(400, "请至少填写学习心得或上传一张打卡图片");
  }

  const minutes = minutesInput ?? existing?.minutes ?? 0;
  const visibility = visibilityInput ?? existing?.visibility ?? "PUBLIC";

  try {
    const saved = await prisma.checkIn.upsert({
      where: { userId_date: { userId, date: today } },
      create: {
        userId,
        date: today,
        minutes,
        note: note || null,
        visibility,
        imagePath,
        imageMime,
      },
      update: {
        minutes,
        note: note || null,
        visibility,
        imagePath,
        imageMime,
      },
      include: {
        user: {
          select: { id: true, username: true, displayName: true, avatarUrl: true },
        },
      },
    });

    if (existing?.imagePath && existing.imagePath !== saved.imagePath) {
      await removeCheckinImageBestEffort(existing.imagePath);
    }
    return serializeCheckin(saved);
  } catch (error) {
    if (savedImage) {
      await removeCheckinImageBestEffort(savedImage.storagePath);
    }
    throw error;
  }
}

export async function deleteCheckinForUser(
  checkinId: string,
  userId: string,
): Promise<void> {
  const checkin = await prisma.checkIn.findUnique({
    where: { id: checkinId },
    select: { id: true, userId: true, imagePath: true },
  });
  if (!checkin) throw new ApiError(404, "打卡记录不存在");
  if (checkin.userId !== userId) {
    throw new ApiError(403, "只能删除自己的打卡记录");
  }
  await prisma.checkIn.delete({ where: { id: checkin.id } });
  await removeCheckinImageBestEffort(checkin.imagePath);
}

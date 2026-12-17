import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { ApiError } from "@/lib/library/http";
import {
  IMAGE_EXTENSION_MIMES,
  matchesMagic,
} from "@/lib/library/constants";
import { resolveStoredPath, writeStoredFile } from "@/lib/storage";
import { MAX_CHECKIN_IMAGE_BYTES } from "./constants";

export { MAX_CHECKIN_IMAGE_BYTES };
const ALLOWED_CHECKIN_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;

export type ValidatedCheckinImage = {
  buffer: Buffer;
  mimeType: string;
  extension: string;
};

export async function validateCheckinImage(file: File): Promise<ValidatedCheckinImage> {
  if (!file || file.size <= 0) {
    throw new ApiError(400, "图片文件为空");
  }
  if (file.size > MAX_CHECKIN_IMAGE_BYTES) {
    throw new ApiError(400, "打卡图片不能超过 5MB");
  }

  const rawExtension = path.extname(file.name || "").toLowerCase();
  let extension = (ALLOWED_CHECKIN_EXTENSIONS as readonly string[]).includes(rawExtension)
    ? rawExtension
    : "";
  if (!extension) {
    const mime = (file.type || "").toLowerCase();
    const matched = Object.entries(IMAGE_EXTENSION_MIMES).find(
      ([ext, value]) =>
        value === mime && (ALLOWED_CHECKIN_EXTENSIONS as readonly string[]).includes(ext),
    );
    extension = matched?.[0] ?? "";
  }
  if (!extension) {
    throw new ApiError(400, "仅支持 JPG、PNG 或 WebP 格式的图片");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length <= 0) throw new ApiError(400, "图片文件为空");
  if (buffer.length > MAX_CHECKIN_IMAGE_BYTES) {
    throw new ApiError(400, "打卡图片不能超过 5MB");
  }

  const kind =
    extension === ".png" ? "PNG" : extension === ".webp" ? "WEBP" : "JPEG";
  if (!matchesMagic(kind, buffer)) {
    throw new ApiError(400, "图片内容与格式不符，请重新选择图片");
  }

  return {
    buffer,
    mimeType: IMAGE_EXTENSION_MIMES[extension],
    extension,
  };
}

export function buildCheckinImagePath(
  userId: string,
  date: string,
  extension: string,
): string {
  if (!/^[A-Za-z0-9_-]+$/.test(userId)) {
    throw new Error("非法的用户标识");
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new Error("非法的日期");
  }
  if (!(ALLOWED_CHECKIN_EXTENSIONS as readonly string[]).includes(extension)) {
    throw new Error("非法的图片格式");
  }
  return `checkins/${userId}/${date}/${randomUUID()}${extension}`;
}

export async function saveCheckinImage(
  userId: string,
  date: string,
  image: ValidatedCheckinImage,
): Promise<{ storagePath: string; mimeType: string }> {
  const storagePath = buildCheckinImagePath(userId, date, image.extension);
  await writeStoredFile(storagePath, image.buffer);
  return { storagePath, mimeType: image.mimeType };
}

export async function removeCheckinImageBestEffort(storagePath: string | null | undefined) {
  if (!storagePath) return;
  try {
    await fs.rm(resolveStoredPath(storagePath), { force: true });
  } catch (error) {
    console.error("[checkin] 清理打卡图片失败：", error);
  }
}

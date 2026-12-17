import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * 本地上传文件存储根目录，可通过 STORAGE_DIR 环境变量覆盖。
 * 默认位于项目根目录下的 storage/uploads（不提交 Git）。
 */
export const STORAGE_ROOT = path.resolve(
  /*turbopackIgnore: true*/
  process.env.STORAGE_DIR ?? path.join(process.cwd(), "storage/uploads"),
);

export async function ensureStorageRoot(): Promise<void> {
  await fs.mkdir(STORAGE_ROOT, { recursive: true });
}

/**
 * 将相对存储路径解析为绝对路径，拒绝绝对路径与路径穿越。
 */
export function resolveStoredPath(storagePath: string): string {
  if (!storagePath || path.isAbsolute(storagePath)) {
    throw new Error("非法的文件路径");
  }
  const normalized = storagePath.replace(/\\/g, "/");
  if (normalized.split("/").some((segment) => segment === "..")) {
    throw new Error("非法的文件路径");
  }
  const resolved = path.resolve(STORAGE_ROOT, normalized);
  if (
    resolved !== STORAGE_ROOT &&
    !resolved.startsWith(`${STORAGE_ROOT}${path.sep}`)
  ) {
    throw new Error("非法的文件路径");
  }
  return resolved;
}

export function getResourceDir(resourceId: string): string {
  return resolveStoredPath(resourceId);
}

export function stageDirFor(runId: string): string {
  return path.join(STORAGE_ROOT, `.staging-${runId}`);
}

export async function writeStoredFile(
  storagePath: string,
  data: Uint8Array | Buffer,
): Promise<void> {
  const target = resolveStoredPath(storagePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
}

export async function writeStagedFile(
  stageDir: string,
  storagePath: string,
  data: Uint8Array | Buffer,
): Promise<void> {
  const normalized = storagePath.replace(/\\/g, "/");
  if (path.isAbsolute(normalized) || normalized.split("/").includes("..")) {
    throw new Error("非法的文件路径");
  }
  const target = path.resolve(stageDir, normalized);
  const stageRoot = path.resolve(stageDir);
  if (target !== stageRoot && !target.startsWith(`${stageRoot}${path.sep}`)) {
    throw new Error("非法的文件路径");
  }
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, data);
}

export async function removeResourceDir(resourceId: string): Promise<void> {
  await fs.rm(getResourceDir(resourceId), { recursive: true, force: true });
}

/**
 * 用暂存目录整体替换某个资料的正式目录：先删旧目录，再重命名。
 */
export async function commitResourceDir(
  stageDir: string,
  resourceId: string,
): Promise<void> {
  await ensureStorageRoot();
  await removeResourceDir(resourceId);
  await fs.rename(stageDir, getResourceDir(resourceId));
}

export async function readStoredFile(storagePath: string): Promise<Buffer> {
  return fs.readFile(/*turbopackIgnore: true*/ resolveStoredPath(storagePath));
}

export async function storedFileExists(storagePath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(/*turbopackIgnore: true*/ resolveStoredPath(storagePath));
    return stat.isFile();
  } catch {
    return false;
  }
}

export async function removeFilesBestEffort(
  resourceIds: string[],
): Promise<void> {
  await Promise.all(
    resourceIds.map(async (id) => {
      try {
        await removeResourceDir(id);
      } catch (error) {
        console.error(`[storage] 清理目录失败：${id}`, error);
      }
    }),
  );
}

export function sanitizeFileName(name: string): string {
  const cleaned = name
    .replace(/[\\/]/g, "_")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
  return cleaned || "file";
}

export function contentDisposition(
  type: "inline" | "attachment",
  fileName: string,
): string {
  const safe = sanitizeFileName(fileName);
  const asciiFallback = safe.replace(/[^\x20-\x7e]/g, "_") || "file";
  return `${type}; filename="${asciiFallback.replace(/"/g, "'")}"; filename*=UTF-8''${encodeURIComponent(safe)}`;
}

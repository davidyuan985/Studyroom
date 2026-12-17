import { parseTags } from "@/lib/format";

/**
 * 科目名称归一化键：NFKC 全角转半角、去首尾空白、小写、连续空白合并。
 */
export function normalizeNameKey(input: string): string {
  return input.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * 科目展示名：NFKC + 去首尾空白 + 连续空白合并，保留大小写。
 */
export function normalizeSubjectName(input: string): string {
  return input.normalize("NFKC").trim().replace(/\s+/g, " ");
}

export function parseListParam(param: string | null | undefined): string[] {
  if (!param) return [];
  const result: string[] = [];
  for (const raw of param.split(",")) {
    const value = raw.trim();
    if (value && !result.includes(value)) result.push(value);
  }
  return result;
}

/**
 * 归一化标签：支持 JSON 字符串、逗号/中文逗号分隔字符串或数组；
 * trim、去空、去重、每项 ≤20 字、最多 8 个。
 */
export function normalizeTags(input: unknown): string[] {
  let raw: unknown[] = [];
  if (Array.isArray(input)) {
    raw = input;
  } else if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      raw = parseTags(trimmed);
    } else {
      raw = trimmed.split(/[,，]/);
    }
  }

  const result: string[] = [];
  for (const item of raw) {
    if (typeof item !== "string") continue;
    const tag = item.trim().slice(0, 20);
    if (tag && !result.includes(tag)) result.push(tag);
    if (result.length >= 8) break;
  }
  return result;
}

export const MATERIAL_TYPES = [
  "COURSEWARE",
  "NOTES",
  "EXERCISE",
  "EXAM",
  "ANSWER",
  "OTHER",
] as const;

export type MaterialTypeValue = (typeof MATERIAL_TYPES)[number];

export const MATERIAL_TYPE_LABELS: Record<MaterialTypeValue, string> = {
  COURSEWARE: "课件",
  NOTES: "笔记",
  EXERCISE: "习题",
  EXAM: "真题",
  ANSWER: "答案",
  OTHER: "拓展",
};

export const ANSWER_STATUSES = [
  "WITH_ANSWER",
  "PARTIAL_ANSWER",
  "WITHOUT_ANSWER",
  "NOT_APPLICABLE",
] as const;

export type AnswerStatusValue = (typeof ANSWER_STATUSES)[number];

export const ANSWER_STATUS_LABELS: Record<AnswerStatusValue, string> = {
  WITH_ANSWER: "含答案",
  PARTIAL_ANSWER: "部分含答案",
  WITHOUT_ANSWER: "无答案",
  NOT_APPLICABLE: "不适用",
};

export const RESOURCE_FORMATS = [
  "PDF",
  "TXT",
  "DOCX",
  "MARKDOWN",
  "HTML",
  "IMAGES",
] as const;

export type ResourceFormatValue = (typeof RESOURCE_FORMATS)[number];

export const RESOURCE_FORMAT_LABELS: Record<ResourceFormatValue, string> = {
  PDF: "PDF",
  TXT: "TXT",
  DOCX: "DOCX",
  MARKDOWN: "Markdown",
  HTML: "HTML",
  IMAGES: "图片组",
};

export const ASSET_KIND_LABELS: Record<string, string> = {
  DOCUMENT: "文档",
  IMAGE: "图片",
};

export function isMaterialType(value: unknown): value is MaterialTypeValue {
  return (
    typeof value === "string" &&
    (MATERIAL_TYPES as readonly string[]).includes(value)
  );
}

export function isAnswerStatus(value: unknown): value is AnswerStatusValue {
  return (
    typeof value === "string" &&
    (ANSWER_STATUSES as readonly string[]).includes(value)
  );
}

export function isResourceFormat(value: unknown): value is ResourceFormatValue {
  return (
    typeof value === "string" &&
    (RESOURCE_FORMATS as readonly string[]).includes(value)
  );
}

/**
 * 解析逗号分隔的枚举多选参数，过滤非法值并去重。
 */
export function parseEnumList<T extends string>(
  param: string | null | undefined,
  allowed: readonly T[],
): T[] {
  if (!param) return [];
  const result: T[] = [];
  for (const raw of param.split(",")) {
    const value = raw.trim();
    if ((allowed as readonly string[]).includes(value) && !result.includes(value as T)) {
      result.push(value as T);
    }
  }
  return result;
}

/** 需要选择具体答案状态的资料类型 */
export const ANSWER_REQUIRED_MATERIAL_TYPES: readonly MaterialTypeValue[] = [
  "EXERCISE",
  "EXAM",
  "ANSWER",
];

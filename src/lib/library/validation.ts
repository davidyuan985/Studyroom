import { z } from "zod";
import {
  ANSWER_REQUIRED_MATERIAL_TYPES,
  ANSWER_STATUSES,
  MATERIAL_TYPES,
} from "./labels";
import { normalizeTags } from "./normalize";

const aliasesSchema = z.preprocess(
  (value) => {
    if (typeof value === "string") {
      return value
        .split(/[,，]/)
        .map((item) => item.trim())
        .filter(Boolean);
    }
    if (Array.isArray(value)) {
      return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return value ?? [];
  },
  z
    .array(z.string().max(20, "单个别名不能超过 20 个字"))
    .max(10, "别名最多填写 10 个"),
);

const tagsSchema = z.preprocess((value) => normalizeTags(value), z.array(z.string()));

export const createSubjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "请输入科目名称")
    .max(30, "科目名称需为 1–30 个字"),
  aliases: aliasesSchema.optional().default([]),
  description: z
    .string()
    .trim()
    .max(200, "简介不能超过 200 个字")
    .optional()
    .nullable(),
});

export const createCourseSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "请输入课程名称")
    .max(60, "课程名称不能超过 60 个字"),
  subjectId: z.string().trim().min(1, "请选择所属科目"),
  code: z.string().trim().max(20, "课程代码不能超过 20 个字符").optional().nullable(),
  description: z
    .string()
    .trim()
    .max(300, "课程简介不能超过 300 个字")
    .optional()
    .nullable(),
  semester: z.string().trim().max(30, "学期不能超过 30 个字").optional().nullable(),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "颜色格式不正确")
    .optional()
    .default("#8C6A4A"),
  icon: z.string().trim().max(8, "图标不能超过 8 个字符").optional().nullable(),
});

export const RESOURCE_CATEGORIES = [
  "COURSE_MATERIAL",
  "BOOK_ARTICLE",
  "GENERAL",
] as const;

export const uploadMetaSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "请输入资料标题")
      .max(100, "标题不能超过 100 个字"),
    description: z
      .string()
      .trim()
      .max(500, "简介不能超过 500 个字")
      .optional()
      .default(""),
    category: z.enum(RESOURCE_CATEGORIES),
    subjectId: z.string().trim().optional().default(""),
    courseId: z.string().trim().optional().default(""),
    materialType: z.enum(MATERIAL_TYPES),
    answerStatus: z.enum(ANSWER_STATUSES),
    semester: z.string().trim().max(30, "学期不能超过 30 个字").optional().default(""),
    tags: tagsSchema.optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.category === "COURSE_MATERIAL" && !data.courseId) {
      ctx.addIssue({
        code: "custom",
        path: ["courseId"],
        message: "课程资料必须选择所属课程",
      });
    }
    if (
      ANSWER_REQUIRED_MATERIAL_TYPES.includes(data.materialType) &&
      data.answerStatus === "NOT_APPLICABLE"
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["answerStatus"],
        message: "习题、真题与答案需选择答案状态",
      });
    }
  });

export const progressSchema = z.object({
  currentPage: z.number().int("页码需为整数").min(1, "页码超出范围"),
});

export function firstZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "参数不正确";
}

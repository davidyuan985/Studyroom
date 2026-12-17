import { randomUUID } from "node:crypto";
import {
  ANSWER_REQUIRED_MATERIAL_TYPES,
} from "@/lib/library/labels";
import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { listResources, parseResourceFilters } from "@/lib/library/queries";
import { firstZodError, uploadMetaSchema } from "@/lib/library/validation";
import { prisma } from "@/lib/prisma";
import { convertTextDocument } from "@/lib/reader/convert";
import { extractPdfDocument } from "@/lib/reader/pdf";
import {
  ensureStorageRoot,
  removeResourceDir,
  writeStoredFile,
} from "@/lib/storage";
import {
  UploadError,
  buildAssetStoragePath,
  classifyUpload,
} from "@/lib/uploads";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const filters = parseResourceFilters(new URL(request.url).searchParams);
    const result = await listResources(filters, user.id);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const form = await request.formData();

    const files = form
      .getAll("files")
      .filter((entry): entry is File => entry instanceof File && entry.size > 0);

    const text = (key: string): string => {
      const value = form.get(key);
      return typeof value === "string" ? value : "";
    };

    const parsed = uploadMetaSchema.safeParse({
      title: text("title"),
      description: text("description"),
      category: text("category"),
      subjectId: text("subjectId"),
      courseId: text("courseId"),
      materialType: text("materialType"),
      answerStatus: text("answerStatus"),
      semester: text("semester"),
      tags: text("tags"),
    });

    if (!parsed.success) {
      throw new ApiError(400, firstZodError(parsed.error));
    }
    const meta = parsed.data;

    let course: { id: string; subjectId: string | null } | null = null;
    if (meta.courseId) {
      course = await prisma.course.findUnique({
        where: { id: meta.courseId },
        select: { id: true, subjectId: true },
      });
      if (!course) throw new ApiError(400, "所选课程不存在");
    }

    let subjectId: string | null = null;
    if (course) {
      subjectId = course.subjectId;
    } else if (meta.subjectId) {
      const subject = await prisma.subject.findUnique({
        where: { id: meta.subjectId },
        select: { id: true },
      });
      if (!subject) throw new ApiError(400, "所选科目不存在");
      subjectId = subject.id;
    }

    let classified;
    try {
      classified = await classifyUpload(files);
    } catch (error) {
      if (error instanceof UploadError) throw new ApiError(400, error.message);
      throw error;
    }

    const resourceId = randomUUID();
    await ensureStorageRoot();

    try {
      let format: "PDF" | "TXT" | "DOCX" | "MARKDOWN" | "HTML" | "IMAGES";
      let fileName: string;
      let fileSize: number;
      let mimeType: string;
      let pageCount: number;
      let extractedText: string;
      const assets: Array<{
        kind: "DOCUMENT" | "IMAGE";
        fileName: string;
        fileSize: number;
        mimeType: string;
        storagePath: string;
        sortOrder: number;
      }> = [];

      if (classified.mode === "document") {
        format = classified.format;
        fileName = classified.fileName;
        fileSize = classified.buffer.length;
        mimeType = classified.mimeType;
        const storagePath = buildAssetStoragePath(resourceId, 0, classified.ext);
        await writeStoredFile(storagePath, classified.buffer);
        assets.push({
          kind: "DOCUMENT",
          fileName,
          fileSize,
          mimeType,
          storagePath,
          sortOrder: 0,
        });

        if (format === "PDF") {
          try {
            const extracted = await extractPdfDocument(classified.buffer);
            pageCount = extracted.pageCount;
            extractedText = extracted.text;
          } catch (error) {
            console.error("[api/resources] PDF 解析失败", error);
            throw new ApiError(400, "PDF 文件解析失败，请确认文件未损坏");
          }
        } else {
          try {
            const converted = await convertTextDocument(format, classified.buffer);
            pageCount = converted.pageCount;
            extractedText = converted.extractedText;
          } catch (error) {
            console.error("[api/resources] 文档解析失败", error);
            throw new ApiError(400, "文档解析失败，请确认文件内容完整");
          }
        }
      } else {
        format = "IMAGES";
        fileName = `${classified.items.length} 张图片`;
        fileSize = classified.items.reduce((sum, item) => sum + item.buffer.length, 0);
        mimeType = "image/*";
        pageCount = classified.items.length;
        extractedText = "";

        for (let index = 0; index < classified.items.length; index += 1) {
          const item = classified.items[index];
          const storagePath = buildAssetStoragePath(resourceId, index, item.ext);
          await writeStoredFile(storagePath, item.buffer);
          assets.push({
            kind: "IMAGE",
            fileName: item.fileName,
            fileSize: item.buffer.length,
            mimeType: item.mimeType,
            storagePath,
            sortOrder: index,
          });
        }
      }

      const answerStatus = ANSWER_REQUIRED_MATERIAL_TYPES.includes(meta.materialType)
        ? meta.answerStatus
        : "NOT_APPLICABLE";

      const resource = await prisma.resource.create({
        data: {
          id: resourceId,
          userId: user.id,
          courseId: course ? course.id : null,
          subjectId,
          title: meta.title,
          description: meta.description || null,
          category: meta.category,
          format,
          materialType: meta.materialType,
          answerStatus,
          pageCount,
          tags: JSON.stringify(meta.tags),
          semester: meta.semester || null,
          fileName,
          fileSize,
          mimeType,
          extractedText,
          assets: { create: assets },
        },
        select: { id: true },
      });

      return json({ id: resource.id }, 201);
    } catch (error) {
      await removeResourceDir(resourceId).catch(() => undefined);
      throw error;
    }
  } catch (error) {
    return errorResponse(error);
  }
}

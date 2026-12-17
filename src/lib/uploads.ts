import { randomBytes } from "node:crypto";
import path from "node:path";
import {
  DOCUMENT_EXTENSION_FORMATS,
  IMAGE_EXTENSION_MIMES,
  MAX_DOC_BYTES,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_TOTAL_BYTES,
  matchesMagic,
  type UploadDocumentFormat,
} from "@/lib/library/constants";

export class UploadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadError";
  }
}

export type ClassifiedDocument = {
  mode: "document";
  format: UploadDocumentFormat;
  fileName: string;
  mimeType: string;
  ext: string;
  buffer: Buffer;
};

export type ClassifiedImageItem = {
  fileName: string;
  mimeType: string;
  ext: string;
  buffer: Buffer;
};

export type ClassifiedUpload =
  | ClassifiedDocument
  | { mode: "images"; items: ClassifiedImageItem[] };

const IMAGE_MAGIC_KIND: Record<string, "PNG" | "JPEG" | "WEBP"> = {
  ".png": "PNG",
  ".jpg": "JPEG",
  ".jpeg": "JPEG",
  ".webp": "WEBP",
};

/**
 * 校验并识别上传文件：单个文档或纯图片组，扩展名 + 魔数双重校验。
 */
export async function classifyUpload(files: File[]): Promise<ClassifiedUpload> {
  if (files.length === 0) {
    throw new UploadError("请选择要上传的文件");
  }

  const docs: ClassifiedDocument[] = [];
  const images: ClassifiedImageItem[] = [];
  let imageTotalBytes = 0;

  for (const file of files) {
    const fileName = file.name || "未命名文件";
    const ext = path.extname(fileName).toLowerCase();
    const docInfo = DOCUMENT_EXTENSION_FORMATS[ext];
    const imageMime = IMAGE_EXTENSION_MIMES[ext];

    if (!docInfo && !imageMime) {
      throw new UploadError("仅支持 PDF、TXT、DOCX、Markdown、HTML 或图片组");
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      throw new UploadError(`文件内容为空：${fileName}`);
    }

    if (docInfo) {
      if (!matchesMagic(docInfo.format, buffer)) {
        throw new UploadError(`文件内容与扩展名不匹配：${fileName}`);
      }
      docs.push({
        mode: "document",
        format: docInfo.format,
        fileName,
        mimeType: docInfo.mimeType,
        ext,
        buffer,
      });
    } else if (imageMime) {
      const kind = IMAGE_MAGIC_KIND[ext];
      if (!matchesMagic(kind, buffer)) {
        throw new UploadError(`文件内容与扩展名不匹配：${fileName}`);
      }
      if (buffer.length > MAX_IMAGE_BYTES) {
        throw new UploadError(`单张图片不能超过 10 MB：${fileName}`);
      }
      imageTotalBytes += buffer.length;
      images.push({ fileName, mimeType: imageMime, ext, buffer });
    }
  }

  if (docs.length > 0 && images.length > 0) {
    throw new UploadError("不能同时上传文档和图片");
  }

  if (docs.length > 1) {
    throw new UploadError("一次只能上传一个文档");
  }

  if (docs.length === 1) {
    const doc = docs[0];
    if (doc.buffer.length > MAX_DOC_BYTES) {
      throw new UploadError("文档大小不能超过 20 MB");
    }
    return doc;
  }

  if (images.length > MAX_IMAGES) {
    throw new UploadError(`图片组最多上传 ${MAX_IMAGES} 张`);
  }
  if (imageTotalBytes > MAX_IMAGE_TOTAL_BYTES) {
    throw new UploadError("图片组总大小不能超过 50 MB");
  }

  return { mode: "images", items: images };
}

/**
 * 生成资料附件的相对存储路径：<resourceId>/<序号>-<随机串><扩展名>。
 */
export function buildAssetStoragePath(
  resourceId: string,
  index: number,
  ext: string,
): string {
  const prefix = String(index + 1).padStart(3, "0");
  const suffix = randomBytes(4).toString("hex");
  return `${resourceId}/${prefix}-${suffix}${ext}`;
}

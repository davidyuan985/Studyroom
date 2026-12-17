import JSZip from "jszip";
import { ApiError, errorResponse, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";
import {
  contentDisposition,
  readStoredFile,
  sanitizeFileName,
} from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireApiUser();
    const { id } = await params;
    const url = new URL(request.url);
    const wantZip = url.searchParams.get("format") === "zip";

    const resource = await prisma.resource.findUnique({
      where: { id },
      include: { assets: { orderBy: { sortOrder: "asc" } } },
    });
    if (!resource) throw new ApiError(404, "资料不存在");
    if (resource.assets.length === 0) {
      throw new ApiError(404, "该资料暂无原文件");
    }

    if (resource.format === "IMAGES" || wantZip) {
      const images = resource.assets.filter((asset) => asset.kind === "IMAGE");
      const targets = images.length > 0 ? images : resource.assets;
      const zip = new JSZip();

      for (let index = 0; index < targets.length; index += 1) {
        const asset = targets[index];
        let buffer: Buffer;
        try {
          buffer = await readStoredFile(asset.storagePath);
        } catch {
          throw new ApiError(404, "原文件不存在");
        }
        const name = `${String(index + 1).padStart(3, "0")}-${sanitizeFileName(asset.fileName)}`;
        zip.file(name, buffer);
      }

      const zipBuffer = await zip.generateAsync({
        type: "nodebuffer",
        compression: "STORE",
      });
      return new Response(new Uint8Array(zipBuffer), {
        status: 200,
        headers: {
          "Content-Type": "application/zip",
          "Content-Disposition": contentDisposition(
            "attachment",
            `${resource.title}-图片组.zip`,
          ),
          "Content-Length": String(zipBuffer.length),
          "X-Content-Type-Options": "nosniff",
        },
      });
    }

    const asset =
      resource.assets.find((item) => item.kind === "DOCUMENT") ??
      resource.assets[0];
    let buffer: Buffer;
    try {
      buffer = await readStoredFile(asset.storagePath);
    } catch {
      throw new ApiError(404, "原文件不存在");
    }

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": asset.mimeType,
        "Content-Disposition": contentDisposition("attachment", asset.fileName),
        "Content-Length": String(buffer.length),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";
import { convertTextDocument } from "@/lib/reader/convert";
import { readStoredFile } from "@/lib/storage";

export const runtime = "nodejs";

const TEXT_FORMATS = ["TXT", "MARKDOWN", "DOCX", "HTML"] as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireApiUser();
    const { id } = await params;

    const resource = await prisma.resource.findUnique({
      where: { id },
      include: { assets: { orderBy: { sortOrder: "asc" } } },
    });
    if (!resource) throw new ApiError(404, "资料不存在");

    const format = resource.format;
    if (!(TEXT_FORMATS as readonly string[]).includes(format)) {
      throw new ApiError(400, "该格式请通过文件流阅读");
    }

    const asset = resource.assets[0];
    if (!asset) throw new ApiError(404, "该资料暂无可用原文件");

    let buffer: Buffer;
    try {
      buffer = await readStoredFile(asset.storagePath);
    } catch {
      throw new ApiError(404, "该资料暂无可用原文件");
    }

    const converted = await convertTextDocument(
      format as (typeof TEXT_FORMATS)[number],
      buffer,
    );

    return json({
      format,
      pageCount: converted.pageCount,
      pages: converted.pages,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

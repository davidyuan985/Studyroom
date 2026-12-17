import { ApiError, errorResponse, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";
import { contentDisposition, readStoredFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  request: Request,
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

    const assetId = new URL(request.url).searchParams.get("asset");
    const asset: (typeof resource.assets)[number] | undefined = assetId
      ? resource.assets.find((item) => item.id === assetId)
      : resource.assets[0];
    if (assetId && !asset) throw new ApiError(404, "附件不存在");
    if (!asset) throw new ApiError(404, "该资料暂无原文件");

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
        "Content-Disposition": contentDisposition("inline", asset.fileName),
        "Content-Length": String(buffer.length),
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

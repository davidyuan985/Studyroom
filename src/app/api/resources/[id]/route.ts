import { isBaselineResourceId } from "@/lib/baseline-materials";
import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getResourceDetail } from "@/lib/library/queries";
import { prisma } from "@/lib/prisma";
import { removeResourceDir } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const detail = await getResourceDetail(id, user.id);
    if (!detail) throw new ApiError(404, "资料不存在");
    return json(detail);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;

    const resource = await prisma.resource.findUnique({
      where: { id },
      select: { id: true, userId: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");
    if (isBaselineResourceId(resource.id)) {
      throw new ApiError(403, "预置学习资料不可删除，可以收藏或上传自己的资料");
    }
    if (resource.userId !== user.id) {
      throw new ApiError(403, "只能删除自己上传的资料");
    }

    await prisma.$transaction([
      prisma.resourceAsset.deleteMany({ where: { resourceId: id } }),
      prisma.favorite.deleteMany({ where: { resourceId: id } }),
      prisma.readingProgress.deleteMany({ where: { resourceId: id } }),
      prisma.studioArtifact.updateMany({
        where: { resourceId: id },
        data: { resourceId: null },
      }),
      prisma.resource.delete({ where: { id } }),
    ]);

    await removeResourceDir(id).catch((error) => {
      console.error(`[api/resources] 清理文件目录失败：${id}`, error);
    });

    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function ensureResource(id: string) {
  const resource = await prisma.resource.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!resource) throw new ApiError(404, "资料不存在");
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await ensureResource(id);

    await prisma.favorite.upsert({
      where: { userId_resourceId: { userId: user.id, resourceId: id } },
      create: { userId: user.id, resourceId: id },
      update: {},
    });

    const favoriteCount = await prisma.favorite.count({
      where: { resourceId: id },
    });
    return json({ isFavorite: true, favoriteCount });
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
    await ensureResource(id);

    await prisma.favorite.deleteMany({
      where: { userId: user.id, resourceId: id },
    });

    const favoriteCount = await prisma.favorite.count({
      where: { resourceId: id },
    });
    return json({ isFavorite: false, favoriteCount });
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { firstZodError, progressSchema } from "@/lib/library/validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;

    const resource = await prisma.resource.findUnique({
      where: { id },
      select: { id: true, pageCount: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");

    const progress = await prisma.readingProgress.findUnique({
      where: { userId_resourceId: { userId: user.id, resourceId: id } },
    });

    return json({
      currentPage: progress?.currentPage ?? 1,
      progressPercent: progress?.progressPercent ?? 0,
      lastReadAt: progress?.lastReadAt.toISOString() ?? null,
      hasProgress: Boolean(progress),
      pageCount: resource.pageCount ?? 1,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;

    const body: unknown = await request.json().catch(() => null);
    const parsed = progressSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, firstZodError(parsed.error));
    }

    const resource = await prisma.resource.findUnique({
      where: { id },
      select: { id: true, pageCount: true },
    });
    if (!resource) throw new ApiError(404, "资料不存在");

    const pageCount = Math.max(1, resource.pageCount ?? 1);
    const currentPage = parsed.data.currentPage;
    if (currentPage < 1 || currentPage > pageCount) {
      throw new ApiError(400, "页码超出范围");
    }

    const progressPercent = Math.min(
      100,
      Math.round((currentPage / pageCount) * 100),
    );
    const lastReadAt = new Date();

    const saved = await prisma.readingProgress.upsert({
      where: { userId_resourceId: { userId: user.id, resourceId: id } },
      create: {
        userId: user.id,
        resourceId: id,
        currentPage,
        progressPercent,
        lastReadAt,
      },
      update: { currentPage, progressPercent, lastReadAt },
    });

    return json({
      currentPage: saved.currentPage,
      progressPercent: saved.progressPercent,
      pageCount,
      lastReadAt: saved.lastReadAt.toISOString(),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

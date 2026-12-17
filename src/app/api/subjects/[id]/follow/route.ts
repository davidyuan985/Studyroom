import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function ensureSubject(id: string) {
  const subject = await prisma.subject.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!subject) throw new ApiError(404, "科目不存在");
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await ensureSubject(id);

    await prisma.subjectFollow.upsert({
      where: { userId_subjectId: { userId: user.id, subjectId: id } },
      create: { userId: user.id, subjectId: id },
      update: {},
    });

    const followerCount = await prisma.subjectFollow.count({
      where: { subjectId: id },
    });
    return json({ isFollowing: true, followerCount });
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
    await ensureSubject(id);

    await prisma.subjectFollow.deleteMany({
      where: { userId: user.id, subjectId: id },
    });

    const followerCount = await prisma.subjectFollow.count({
      where: { subjectId: id },
    });
    return json({ isFollowing: false, followerCount });
  } catch (error) {
    return errorResponse(error);
  }
}

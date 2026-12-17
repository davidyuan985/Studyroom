import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

async function ensureCourse(id: string) {
  const course = await prisma.course.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!course) throw new ApiError(404, "课程不存在");
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await ensureCourse(id);

    await prisma.courseFollow.upsert({
      where: { userId_courseId: { userId: user.id, courseId: id } },
      create: { userId: user.id, courseId: id },
      update: {},
    });

    const followerCount = await prisma.courseFollow.count({
      where: { courseId: id },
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
    await ensureCourse(id);

    await prisma.courseFollow.deleteMany({
      where: { userId: user.id, courseId: id },
    });

    const followerCount = await prisma.courseFollow.count({
      where: { courseId: id },
    });
    return json({ isFollowing: false, followerCount });
  } catch (error) {
    return errorResponse(error);
  }
}

import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { listCourses } from "@/lib/library/queries";
import { createCourseSchema, firstZodError } from "@/lib/library/validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const searchParams = new URL(request.url).searchParams;
    const subjectId = searchParams.get("subjectId")?.trim() || undefined;
    const followed = searchParams.get("followed") === "1";
    const q = searchParams.get("q")?.trim().slice(0, 80) || undefined;

    const items = await listCourses(user.id, { subjectId, followed, q });
    return json({ items });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body: unknown = await request.json().catch(() => null);
    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, firstZodError(parsed.error));
    }

    const data = parsed.data;
    const subject = await prisma.subject.findUnique({
      where: { id: data.subjectId },
      select: { id: true, name: true },
    });
    if (!subject) throw new ApiError(400, "所属科目不存在");

    const duplicate = await prisma.course.findFirst({
      where: { subjectId: subject.id, title: data.title },
      select: { id: true },
    });
    if (duplicate) throw new ApiError(409, "该科目下已存在同名课程");

    const course = await prisma.$transaction(async (tx) => {
      const created = await tx.course.create({
        data: {
          userId: user.id,
          subjectId: subject.id,
          title: data.title,
          code: data.code?.trim() || null,
          description: data.description?.trim() || null,
          semester: data.semester?.trim() || null,
          color: data.color,
          icon: data.icon?.trim() || null,
        },
      });
      await tx.courseFollow.create({
        data: { userId: user.id, courseId: created.id },
      });
      return created;
    });

    return json(
      {
        course: {
          id: course.id,
          title: course.title,
          code: course.code,
          description: course.description,
          color: course.color,
          icon: course.icon,
          semester: course.semester,
          subject: { id: subject.id, name: subject.name },
          resourceCount: 0,
          followerCount: 1,
          isFollowed: true,
          createdAt: course.createdAt.toISOString(),
        },
      },
      201,
    );
  } catch (error) {
    return errorResponse(error);
  }
}

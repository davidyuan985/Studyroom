import {
  ApiError,
  errorResponse,
  isUniqueConstraintError,
  json,
  requireApiUser,
} from "@/lib/library/http";
import { normalizeNameKey, normalizeSubjectName } from "@/lib/library/normalize";
import { listSubjects } from "@/lib/library/queries";
import { createSubjectSchema, firstZodError } from "@/lib/library/validation";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireApiUser();
    const items = await listSubjects(user.id);
    return json({ items });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body: unknown = await request.json().catch(() => null);
    const parsed = createSubjectSchema.safeParse(body);
    if (!parsed.success) {
      throw new ApiError(400, firstZodError(parsed.error));
    }

    const name = normalizeSubjectName(parsed.data.name);
    const nameKey = normalizeNameKey(name);
    if (!nameKey) throw new ApiError(400, "请输入科目名称");

    const existing = await prisma.subject.findUnique({
      where: { nameKey },
      select: { id: true },
    });
    if (existing) throw new ApiError(409, "该科目已存在");

    const aliases = parsed.data.aliases ?? [];
    const description = parsed.data.description?.trim() || null;

    try {
      const created = await prisma.$transaction(async (tx) => {
        const subject = await tx.subject.create({
          data: {
            name,
            nameKey,
            aliases: JSON.stringify(aliases),
            description,
            createdById: user.id,
          },
        });
        await tx.subjectFollow.create({
          data: { userId: user.id, subjectId: subject.id },
        });
        return subject;
      });

      return json(
        {
          subject: {
            id: created.id,
            name: created.name,
            aliases,
            description: created.description,
            courseCount: 0,
            followerCount: 1,
            isFollowed: true,
            createdAt: created.createdAt.toISOString(),
          },
        },
        201,
      );
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw new ApiError(409, "该科目已存在");
      }
      throw error;
    }
  } catch (error) {
    return errorResponse(error);
  }
}

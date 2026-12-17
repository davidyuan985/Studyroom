import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { createComment } from "@/lib/community/queries";
import { parseCreateCommentBody } from "@/lib/community/validation";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const input = parseCreateCommentBody(body);
    const comment = await createComment(user.id, id, input);
    return json({ comment }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

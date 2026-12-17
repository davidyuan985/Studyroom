import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { setTopicResolved } from "@/lib/community/queries";
import { parseResolvedBody } from "@/lib/community/validation";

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
    const resolved = parseResolvedBody(body);
    const topic = await setTopicResolved(id, user.id, resolved);
    return json({ topic });
  } catch (error) {
    return errorResponse(error);
  }
}

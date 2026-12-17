import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getTopicDetail } from "@/lib/community/queries";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireApiUser();
    const { id } = await params;
    const detail = await getTopicDetail(id);
    if (!detail) throw new ApiError(404, "话题不存在");
    return json({ detail });
  } catch (error) {
    return errorResponse(error);
  }
}

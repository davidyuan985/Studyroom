import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getCourseHome } from "@/lib/library/queries";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const result = await getCourseHome(id, user.id);
    if (!result) throw new ApiError(404, "课程不存在");

    return json({
      course: result.course,
      packageGroups: result.packageGroups,
      missingTypes: result.missingTypes,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

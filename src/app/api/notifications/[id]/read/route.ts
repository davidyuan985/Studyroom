import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { markNotificationRead } from "@/lib/community/queries";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const notification = await markNotificationRead(id, user.id);
    return json({ notification });
  } catch (error) {
    return errorResponse(error);
  }
}

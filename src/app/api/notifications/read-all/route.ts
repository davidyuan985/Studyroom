import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { markAllNotificationsRead } from "@/lib/community/queries";

export const runtime = "nodejs";

export async function POST() {
  try {
    const user = await requireApiUser();
    const result = await markAllNotificationsRead(user.id);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

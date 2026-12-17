import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { listNotifications } from "@/lib/community/queries";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireApiUser();
    const result = await listNotifications(user.id);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

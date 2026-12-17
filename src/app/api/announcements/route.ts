import { errorResponse, json } from "@/lib/library/http";
import { listActiveAnnouncements } from "@/lib/community/queries";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const rawLimit = Number.parseInt(searchParams.get("limit") ?? "2", 10);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 2;
    const items = await listActiveAnnouncements(limit);
    return json({ items });
  } catch (error) {
    return errorResponse(error);
  }
}

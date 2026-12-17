import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getBeijingDateString } from "@/lib/checkin/date";
import { getTodayCheckin } from "@/lib/checkin/queries";
import { getDailyQuote } from "@/lib/checkin/quotes";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await requireApiUser();
    const date = getBeijingDateString();
    const checkin = await getTodayCheckin(user.id);
    return json({ date, checkin, quote: getDailyQuote(date) });
  } catch (error) {
    return errorResponse(error);
  }
}

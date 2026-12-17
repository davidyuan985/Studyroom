import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getBeijingDateString } from "@/lib/checkin/date";
import { listMyCheckins, listPublicCheckins } from "@/lib/checkin/queries";
import { upsertTodayCheckin, type CheckinRawInput } from "@/lib/checkin/service";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope")?.trim() || "mine";
    const month = searchParams.get("month");

    if (scope !== "mine" && scope !== "public") {
      throw new ApiError(400, "查询范围不正确");
    }

    const items =
      scope === "public"
        ? await listPublicCheckins({ month })
        : await listMyCheckins(user.id, { month });

    return json({ scope, date: getBeijingDateString(), items });
  } catch (error) {
    return errorResponse(error);
  }
}

async function parseCheckinRequest(request: Request): Promise<CheckinRawInput> {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
  if (contentType.includes("application/json")) {
    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const record = body as Record<string, unknown>;
    return {
      note: record.note,
      minutes: record.minutes,
      visibility: record.visibility,
      image: null,
      removeImage: record.removeImage === true || record.removeImage === "true",
    };
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, "请求参数不正确");
  }
  const imageEntry = form.get("image");
  const image =
    imageEntry && typeof imageEntry !== "string" && imageEntry.size > 0
      ? imageEntry
      : null;
  const removeEntry = form.get("removeImage");
  return {
    note: form.get("note") ?? undefined,
    minutes: form.get("minutes") ?? undefined,
    visibility: form.get("visibility") ?? undefined,
    image,
    removeImage: removeEntry === "true" || removeEntry === "1",
  };
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const raw = await parseCheckinRequest(request);
    const checkin = await upsertTodayCheckin(user.id, raw);
    return json({ checkin });
  } catch (error) {
    return errorResponse(error);
  }
}

import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { deleteCheckinForUser } from "@/lib/checkin/service";

export const runtime = "nodejs";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    await deleteCheckinForUser(id, user.id);
    return json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}

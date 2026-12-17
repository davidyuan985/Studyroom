import { ApiError, errorResponse, requireApiUser } from "@/lib/library/http";
import { getCheckinImageForViewer } from "@/lib/checkin/queries";
import { readStoredFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireApiUser();
    const { id } = await params;
    const { imagePath, imageMime } = await getCheckinImageForViewer(id, user.id);

    let buffer: Buffer;
    try {
      buffer = await readStoredFile(imagePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException)?.code === "ENOENT") {
        throw new ApiError(404, "打卡图片不存在");
      }
      throw error;
    }

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": imageMime,
        "Content-Length": String(buffer.length),
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}

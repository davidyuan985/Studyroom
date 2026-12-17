import { errorResponse, json, requireApiUser } from "@/lib/library/http";
import { getPublicAiConfig } from "@/lib/ai/provider";

export const runtime = "nodejs";

export async function GET() {
  try {
    await requireApiUser();
    return json(getPublicAiConfig());
  } catch (error) {
    return errorResponse(error);
  }
}

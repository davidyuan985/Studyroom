import { ApiError, errorResponse, json, requireApiUser } from "@/lib/library/http";
import { createTopic, listTopics } from "@/lib/community/queries";
import {
  parseCreateTopicBody,
  parseTopicListQuery,
} from "@/lib/community/validation";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    await requireApiUser();
    const query = parseTopicListQuery(new URL(request.url));
    const result = await listTopics(query);
    return json(result);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    const body: unknown = await request.json().catch(() => null);
    if (typeof body !== "object" || body === null) {
      throw new ApiError(400, "请求参数不正确");
    }
    const input = parseCreateTopicBody(body);
    const topic = await createTopic(user.id, input);
    return json({ topic }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}

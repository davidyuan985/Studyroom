export const TOPIC_TYPES = ["DISCUSSION", "RESOURCE_REQUEST"] as const;
export type TopicTypeValue = (typeof TOPIC_TYPES)[number];

export const TOPIC_TYPE_LABELS: Record<TopicTypeValue, string> = {
  DISCUSSION: "学习话题",
  RESOURCE_REQUEST: "求资料",
};

export const MAX_TOPIC_TITLE = 80;
export const MAX_TOPIC_CONTENT = 5000;
export const MAX_COMMENT_CONTENT = 2000;
export const MAX_TOPIC_TAGS = 8;
export const MAX_TAG_LENGTH = 20;
export const MAX_RECOMMENDED_RESOURCES = 3;
export const COMMUNITY_PAGE_SIZE = 10;
export const COMMUNITY_MAX_PAGE_SIZE = 30;

export function isTopicType(value: unknown): value is TopicTypeValue {
  return typeof value === "string" && (TOPIC_TYPES as readonly string[]).includes(value);
}

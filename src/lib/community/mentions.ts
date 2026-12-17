const MENTION_PATTERN = /@([A-Za-z0-9_]{3,20})/g;

/** 从正文中提取 @用户名，统一小写、去重并保持出现顺序 */
export function extractMentionUsernames(content: string): string[] {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const match of content.matchAll(MENTION_PATTERN)) {
    const username = match[1].toLowerCase();
    if (seen.has(username)) continue;
    seen.add(username);
    names.push(username);
  }
  return names;
}

export function excerptText(content: string, maxLength = 120): string {
  const compact = content.replace(/\s+/g, " ").trim();
  if (compact.length <= maxLength) return compact;
  return `${compact.slice(0, Math.max(1, maxLength - 1))}…`;
}

const DEFAULT_AI_DAILY_LIMIT = 200;
const MAX_AI_DAILY_LIMIT = 100000;

export const AI_DAILY_LIMIT_NOTICE =
  "今日在线 AI 调用次数已达上限，已自动切换为本地离线模式，明天将自动恢复。";
export const AI_BUSY_NOTICE =
  "当前 AI 请求较频繁，已自动切换为本地离线模式，请稍后再试。";

export type OnlineAiSlot =
  | { allowed: true; release: () => void }
  | {
      allowed: false;
      reason: "daily_limit" | "concurrency";
      notice: string;
    };

const dailyCounts = new Map<string, number>();
const globalDailyCounts = new Map<string, number>();
const activeUsers = new Set<string>();

function parseDailyLimit(raw: string | undefined): number {
  if (!raw) return DEFAULT_AI_DAILY_LIMIT;
  const parsed = Number.parseInt(raw.trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 0) return DEFAULT_AI_DAILY_LIMIT;
  return Math.min(parsed, MAX_AI_DAILY_LIMIT);
}

export function getAiDailyLimit(): number {
  return parseDailyLimit(process.env.AI_DAILY_LIMIT);
}

const beijingDateFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function getBeijingDateKey(now: Date = new Date()): string {
  const parts = beijingDateFormatter.formatToParts(now);
  const pick = (type: "year" | "month" | "day") =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")}`;
}

function pruneExpiredDateKeys(currentDateKey: string): void {
  const prefix = `${currentDateKey}:`;
  for (const key of dailyCounts.keys()) {
    if (!key.startsWith(prefix)) dailyCounts.delete(key);
  }
  for (const key of globalDailyCounts.keys()) {
    if (key !== currentDateKey) globalDailyCounts.delete(key);
  }
}

/**
 * 获取一次在线 AI 调用的额度与并发槽位；未触发限制时需在调用结束后 release()。
 * 每日额度按北京时间自然日统计，由 AI_DAILY_LIMIT 配置（默认 200），
 * 同时作为单用户每日上限与全站每日总上限，避免通过注册多个账号绕过限流。
 */
export function acquireOnlineAiSlot(userId?: string): OnlineAiSlot {
  const dateKey = getBeijingDateKey();
  pruneExpiredDateKeys(dateKey);
  const dailyLimit = getAiDailyLimit();

  if (userId) {
    if (activeUsers.has(userId)) {
      return { allowed: false, reason: "concurrency", notice: AI_BUSY_NOTICE };
    }

    const usageKey = `${dateKey}:${userId}`;
    const used = dailyCounts.get(usageKey) ?? 0;
    if (used >= dailyLimit) {
      return { allowed: false, reason: "daily_limit", notice: AI_DAILY_LIMIT_NOTICE };
    }
  }

  const globalUsed = globalDailyCounts.get(dateKey) ?? 0;
  if (globalUsed >= dailyLimit) {
    return { allowed: false, reason: "daily_limit", notice: AI_DAILY_LIMIT_NOTICE };
  }

  if (userId) {
    const usageKey = `${dateKey}:${userId}`;
    dailyCounts.set(usageKey, (dailyCounts.get(usageKey) ?? 0) + 1);
    activeUsers.add(userId);
  }
  globalDailyCounts.set(dateKey, globalUsed + 1);

  let released = false;
  return {
    allowed: true,
    release: () => {
      if (released) return;
      released = true;
      if (userId) activeUsers.delete(userId);
    },
  };
}

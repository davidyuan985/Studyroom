export const BEIJING_TIME_ZONE = "Asia/Shanghai";

/**
 * 获取北京时间（Asia/Shanghai）的 YYYY-MM-DD 日期字符串。
 * 服务端统一以此作为每日打卡的归属日期。
 */
export function getBeijingDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BEIJING_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== "literal") values[part.type] = part.value;
  }
  return `${values.year}-${values.month}-${values.day}`;
}

export function isValidDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map((item) => Number.parseInt(item, 10));
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  );
}

export function isValidMonthString(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** 将 YYYY-MM-DD 日期转换为中文展示文案（日期 + 星期） */
export function formatCheckinDateLabel(dateString: string): string {
  if (!isValidDateString(dateString)) return dateString;
  const probe = new Date(`${dateString}T00:00:00+08:00`);
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: BEIJING_TIME_ZONE,
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(probe);
}

/** 计算两个 YYYY-MM-DD 日期相差的天数（to - from） */
export function diffDateStrings(from: string, to: string): number {
  const fromMs = Date.parse(`${from}T00:00:00+00:00`);
  const toMs = Date.parse(`${to}T00:00:00+00:00`);
  return Math.round((toMs - fromMs) / 86_400_000);
}

export function shiftDateString(dateString: string, deltaDays: number): string {
  const base = new Date(`${dateString}T00:00:00+00:00`);
  base.setUTCDate(base.getUTCDate() + deltaDays);
  const year = base.getUTCFullYear();
  const month = String(base.getUTCMonth() + 1).padStart(2, "0");
  const day = String(base.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** 将分钟数格式化为「X 小时 Y 分钟」 */
export function formatStudyMinutes(totalMinutes: number): string {
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "0 分钟";
  const minutes = Math.round(totalMinutes);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours > 0 && rest > 0) return `${hours} 小时 ${rest} 分钟`;
  if (hours > 0) return `${hours} 小时`;
  return `${rest} 分钟`;
}

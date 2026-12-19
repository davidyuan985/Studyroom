import { createHash } from "node:crypto";

export type FortuneTier = "大吉" | "中吉" | "小吉" | "中平" | "小凶" | "凶";

export type FortuneTone = "sage" | "gold" | "soft";

export type DailyFortune = {
  tier: FortuneTier;
  message: string;
  tone: FortuneTone;
  yi: [string, string];
  ji: [string, string];
};

type FortuneTierConfig = {
  tier: FortuneTier;
  weight: number;
  message: string;
  tone: FortuneTone;
};

const FORTUNE_TIERS: FortuneTierConfig[] = [
  {
    tier: "大吉",
    weight: 12,
    tone: "sage",
    message: "今天状态在线，脑子转得比闹钟还快，适合啃下最硬的那块骨头。",
  },
  {
    tier: "中吉",
    weight: 22,
    tone: "sage",
    message: "手感不错的一天，按自己的节奏推进，收获会比预期多一点。",
  },
  {
    tier: "小吉",
    weight: 28,
    tone: "sage",
    message: "小确幸藏在细节里，完成一件小事就值得给自己一个肯定。",
  },
  {
    tier: "中平",
    weight: 25,
    tone: "gold",
    message: "平稳是今天的主旋律，不必追求爆发，把日常任务稳稳做完就好。",
  },
  {
    tier: "小凶",
    weight: 9,
    tone: "soft",
    message: "可能会遇到一点小卡壳，宜放慢节奏、早点休息也是生产力。",
  },
  {
    tier: "凶",
    weight: 4,
    tone: "soft",
    message: "状态暂时不太在线也没关系，宜放慢节奏、早点休息也是生产力。",
  },
];

export const FORTUNE_YI_ITEMS = [
  "去图书馆抢一个窗边座位",
  "整理一页错题本",
  "早八坐前排听讲",
  "精读一篇专业文献",
  "把大任务拆成 25 分钟小块",
  "给室友带一杯热饮顺便聊两句",
  "课前十分钟翻一遍上节笔记",
  "整理桌面再开始学习",
  "用番茄钟完成一轮专注",
  "把待办清单划掉最重要的一件",
  "去操场或校园里散步十分钟",
  "把手机调成免打扰模式",
  "主动向老师或助教问一个卡住的问题",
  "睡前把明天的书包和衣服准备好",
  "抄一遍需要背下来的公式或概念",
  "和同学组队互相抽查知识点",
  "给复习资料标上重点页码",
  "写一段今天学到的东西讲给自己听",
  "中午小睡二十分钟再继续",
  "认真吃一顿不将就的饭",
] as const;

export const FORTUNE_JI_ITEMS = [
  "凌晨两点刷短视频",
  "躺床上看网课",
  "遇到报错不看日志乱改",
  "临近截止才动工",
  "边写作业边开五六个聊天窗口",
  "一页没看懂就急着翻下一页",
  "只划重点却不回头复习",
  "把咖啡和功能饮料当水喝",
  "通宵补作业",
  "和别人的进度盲目比较",
  "收藏了资料就当学过",
  "在群里问能自己查到的问题",
  "拖到最后一刻才想着小组分工",
  "为了省事直接抄答案",
  "一直刷消息等一个不确定的回复",
  "用熬夜惩罚白天的低效",
] as const;

const TOTAL_WEIGHT = FORTUNE_TIERS.reduce((sum, item) => sum + item.weight, 0);

function hashBytes(input: string): Buffer {
  return createHash("sha256").update(input).digest();
}

function pickTier(roll: number): FortuneTierConfig {
  let cursor = roll % TOTAL_WEIGHT;
  for (const config of FORTUNE_TIERS) {
    if (cursor < config.weight) return config;
    cursor -= config.weight;
  }
  return FORTUNE_TIERS[FORTUNE_TIERS.length - 1];
}

function pickTwoDistinct<T>(
  items: readonly T[],
  firstSeed: number,
  secondSeed: number,
): [T, T] {
  const first = firstSeed % items.length;
  let second = secondSeed % (items.length - 1);
  if (second >= first) second += 1;
  return [items[first], items[second]];
}

/**
 * 按「用户 ID + 北京时间当天日期」做确定性抽签：
 * 同一位同学同一天每次刷新结果一致，不同同学各有不同签运。
 */
export function getDailyFortune(
  userId: string,
  dateString: string,
): DailyFortune {
  const digest = hashBytes(`${userId}:${dateString}`);
  const tierConfig = pickTier(digest.readUInt32BE(0));
  const yi = pickTwoDistinct(
    FORTUNE_YI_ITEMS,
    digest.readUInt32BE(4),
    digest.readUInt32BE(8),
  );
  const ji = pickTwoDistinct(
    FORTUNE_JI_ITEMS,
    digest.readUInt32BE(12),
    digest.readUInt32BE(16),
  );

  return {
    tier: tierConfig.tier,
    message: tierConfig.message,
    tone: tierConfig.tone,
    yi,
    ji,
  };
}

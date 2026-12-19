import { Sparkles } from "lucide-react";
import Link from "next/link";
import { fortuneBadgeClassName } from "@/components/checkin/fortune-card";
import type { DailyFortune } from "@/lib/checkin/fortune";

export function FortuneBadge({ fortune }: { fortune: DailyFortune }) {
  return (
    <Link
      href="/checkin"
      title="查看今日学习运势与签文"
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition hover:brightness-95 ${fortuneBadgeClassName(fortune.tone)}`}
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      今日签运 · {fortune.tier}
    </Link>
  );
}

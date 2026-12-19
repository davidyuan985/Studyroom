import { ScrollText, Sparkles } from "lucide-react";
import type { DailyFortune, FortuneTone } from "@/lib/checkin/fortune";

const TONE_BADGE_CLASSES: Record<FortuneTone, string> = {
  sage: "border-sage/35 bg-sage/15 text-[#4f6f5e]",
  gold: "border-gold/50 bg-gold/20 text-accent-deep",
  soft: "border-danger/25 bg-danger/10 text-danger",
};

export function fortuneBadgeClassName(tone: FortuneTone): string {
  return TONE_BADGE_CLASSES[tone];
}

export function FortuneCard({ fortune }: { fortune: DailyFortune }) {
  return (
    <section
      aria-label="今日学习运势"
      className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-card via-paper to-paper-deep/70 p-5 shadow-sm sm:p-7"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-accent">
            <ScrollText className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-medium tracking-wide text-accent-deep">
              今日学习运势 · 今日签文
            </p>
            <p className="mt-0.5 text-xs text-ink-soft">
              每天零点刷新，仅供会心一笑
            </p>
          </div>
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 font-serif text-sm font-semibold ${fortuneBadgeClassName(fortune.tone)}`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          {fortune.tier}
        </span>
      </div>

      <p className="mt-4 font-serif text-lg leading-relaxed text-ink sm:text-xl">
        {fortune.message}
      </p>

      <div className="mt-5 grid flex-1 gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-sage/25 bg-sage/10 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#4f6f5e]">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage/20 text-[11px]">
              宜
            </span>
            今日宜
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-ink">
            {fortune.yi.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-sage"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-danger/20 bg-danger/[0.06] p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-danger">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-danger/15 text-[11px]">
              忌
            </span>
            今日忌
          </p>
          <ul className="mt-2.5 space-y-1.5 text-sm leading-relaxed text-ink">
            {fortune.ji.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danger/70"
                  aria-hidden="true"
                />
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

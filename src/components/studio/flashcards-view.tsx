"use client";

import { CheckCircle2, ChevronLeft, ChevronRight, Circle, RotateCcw } from "lucide-react";
import { useState } from "react";
import { RichContent } from "@/components/content/rich-content";
import type { Flashcard } from "@/lib/ai/schemas";

export function FlashcardsView({
  cards,
  mastered,
  onToggleMastered,
}: {
  cards: Flashcard[];
  mastered: string[];
  onToggleMastered: (cardId: string) => void;
}) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  if (cards.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-paper/40 px-4 py-10 text-center text-sm text-ink-soft">
        暂无抽认卡，请重新生成。
      </div>
    );
  }

  const safeIndex = Math.min(index, cards.length - 1);
  const current = cards[safeIndex];
  const isMastered = mastered.includes(current.id);
  const masteredCount = cards.filter((card) => mastered.includes(card.id)).length;

  const goTo = (nextIndex: number) => {
    setIndex(Math.max(0, Math.min(cards.length - 1, nextIndex)));
    setFlipped(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <span className="rounded-full bg-paper-deep px-2.5 py-1 font-medium text-ink">
          第 {safeIndex + 1} / {cards.length} 张
        </span>
        <span className="inline-flex items-center gap-1.5">
          <CheckCircle2 className="h-3.5 w-3.5 text-sage" aria-hidden="true" />
          已掌握 {masteredCount} / {cards.length}
        </span>
      </div>

      <div className="[perspective:1200px]">
        <button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          className="block w-full text-left"
          aria-label="翻转抽认卡"
          data-flashcard-card="true"
        >
          <div
            className={`relative min-h-[270px] w-full transition-transform duration-500 [transform-style:preserve-3d] ${
              flipped ? "[transform:rotateY(180deg)]" : ""
            }`}
          >
            <div
              className="absolute inset-0 flex flex-col rounded-2xl border border-line bg-card p-5 shadow-sm [backface-visibility:hidden] sm:p-7"
              data-flashcard-front={flipped ? "false" : "true"}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-deep">
                  正面 · 问题
                </span>
                {isMastered ? (
                  <span className="rounded-full bg-sage/15 px-2.5 py-0.5 text-[11px] font-medium text-[#4f6f5e]">
                    已掌握
                  </span>
                ) : null}
              </div>
              <div className="flex w-full flex-1 items-center justify-center overflow-y-auto py-5">
                <RichContent
                  content={current.front}
                  compact
                  align="center"
                  className="w-full font-serif text-lg font-medium leading-relaxed text-ink sm:text-xl"
                />
              </div>
              <p className="flex items-center justify-center gap-1.5 text-xs text-ink-soft">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                点击卡片翻转查看答案
              </p>
            </div>

            <div
              className="absolute inset-0 flex flex-col rounded-2xl border border-accent/30 bg-[#fbf4e8] p-5 shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-7"
              data-flashcard-back={flipped ? "true" : "false"}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-medium text-accent-deep">
                  背面 · 答案
                </span>
                {isMastered ? (
                  <span className="rounded-full bg-sage/15 px-2.5 py-0.5 text-[11px] font-medium text-[#4f6f5e]">
                    已掌握
                  </span>
                ) : null}
              </div>
              <div className="flex w-full flex-1 items-center justify-center overflow-y-auto py-5">
                <RichContent
                  content={current.back}
                  compact
                  align="center"
                  className="w-full text-sm leading-relaxed text-ink sm:text-base"
                />
              </div>
              <p className="text-center text-xs text-ink-soft">再次点击返回问题面</p>
            </div>
          </div>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goTo(safeIndex - 1)}
            disabled={safeIndex === 0}
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
            data-flashcard-prev="true"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            上一张
          </button>
          <button
            type="button"
            onClick={() => goTo(safeIndex + 1)}
            disabled={safeIndex === cards.length - 1}
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
            data-flashcard-next="true"
          >
            下一张
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleMastered(current.id)}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
            isMastered
              ? "border border-sage/40 bg-sage/15 text-[#4f6f5e] hover:bg-sage/25"
              : "border border-line bg-card text-ink hover:border-accent/40 hover:text-accent"
          }`}
          data-flashcard-mastery="true"
        >
          {isMastered ? (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Circle className="h-4 w-4" aria-hidden="true" />
          )}
          {isMastered ? "已掌握 · 点击取消" : "标记为已掌握"}
        </button>
      </div>
    </div>
  );
}

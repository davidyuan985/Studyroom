"use client";

import { CheckCircle2, Lightbulb, RotateCcw, XCircle } from "lucide-react";
import { useState } from "react";
import { RichContent } from "@/components/content/rich-content";
import type { QuizQuestion, QuizResponse } from "@/lib/ai/schemas";

function normalizeShortAnswer(value: string): string {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s，,。.；;：:！!？?、"'“”‘’（）()【】\[\]]/g, "");
}

function gradeShortAnswer(input: string, question: Extract<QuizQuestion, { type: "short" }>): boolean {
  const normalized = normalizeShortAnswer(input);
  if (!normalized) return false;
  const accepted = [question.answer, ...question.acceptedAnswers]
    .map(normalizeShortAnswer)
    .filter(Boolean);
  if (accepted.some((item) => item === normalized)) return true;
  if (normalized.length >= 4 && accepted.some((item) => item.includes(normalized))) {
    return true;
  }
  return false;
}

export function QuizView({
  questions,
  responses,
  onSaveResponses,
}: {
  questions: QuizQuestion[];
  responses: Record<string, QuizResponse>;
  onSaveResponses: (responses: Record<string, QuizResponse>) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (questions.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-paper/40 px-4 py-10 text-center text-sm text-ink-soft">
        暂无测验题，请重新生成。
      </div>
    );
  }

  const answeredCount = questions.filter((question) => Boolean(responses[question.id])).length;
  const correctCount = questions.filter((question) => responses[question.id]?.correct).length;
  const allAnswered = answeredCount === questions.length;

  const setDraft = (id: string, value: string) => {
    setDrafts((previous) => ({ ...previous, [id]: value }));
  };

  const submitQuestion = (question: QuizQuestion) => {
    if (responses[question.id]) return;
    const value = (drafts[question.id] ?? "").trim();
    if (!value) return;

    let correct = false;
    if (question.type === "single") {
      correct = value.toUpperCase() === question.answer;
    } else {
      correct = gradeShortAnswer(value, question);
    }

    onSaveResponses({
      ...responses,
      [question.id]: { value, correct },
    });
  };

  const retryQuestion = (questionId: string) => {
    const next = { ...responses };
    delete next[questionId];
    onSaveResponses(next);
    setDrafts((previous) => ({ ...previous, [questionId]: "" }));
  };

  const resetAll = () => {
    onSaveResponses({});
    setDrafts({});
  };

  return (
    <div className="space-y-4" data-quiz-view="true">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper/60 px-3.5 py-2.5">
        <p className="text-xs text-ink-soft">
          已答 <span className="font-semibold text-ink">{answeredCount}</span> / {questions.length} 题 ·
          正确 <span className="font-semibold text-[#4f6f5e]">{correctCount}</span> 题
          {allAnswered ? (
            <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent-deep">
              本轮得分 {correctCount} / {questions.length}
            </span>
          ) : null}
        </p>
        {answeredCount > 0 ? (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-xs text-ink transition hover:border-accent/40 hover:text-accent"
            data-quiz-reset="true"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            重新测验
          </button>
        ) : null}
      </div>

      <ol className="space-y-4">
        {questions.map((question, index) => {
          const saved = responses[question.id];
          const draft = drafts[question.id] ?? saved?.value ?? "";
          const isSingle = question.type === "single";

          return (
            <li
              key={question.id}
              className="rounded-2xl border border-line bg-card p-4 shadow-sm sm:p-5"
              data-quiz-question={question.id}
              data-quiz-type={question.type}
            >
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-xs font-semibold text-accent-deep">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        isSingle
                          ? "bg-sage/15 text-[#4f6f5e]"
                          : "bg-gold/25 text-[#7a5c22]"
                      }`}
                    >
                      {isSingle ? "单选题" : "简答题"}
                    </span>
                    {saved ? (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          saved.correct
                            ? "bg-sage/15 text-[#4f6f5e]"
                            : "bg-danger/10 text-danger"
                        }`}
                      >
                        {saved.correct ? "回答正确" : "回答错误"}
                      </span>
                    ) : null}
                  </div>
                  <RichContent
                    content={question.question}
                    compact
                    inline
                    className="text-sm font-medium leading-relaxed text-ink"
                  />
                </div>
              </div>

              <div className="mt-3 pl-0 sm:pl-8">
                {isSingle ? (
                  <div className="space-y-2" role="group" aria-label="选项">
                    {question.options.map((option, optionIndex) => {
                      const letter = String.fromCharCode(65 + optionIndex);
                      const selected = draft.toUpperCase() === letter;
                      const isCorrectOption = saved && letter === question.answer;
                      const isWrongSelected = saved && selected && !saved.correct;

                      return (
                        <button
                          key={letter}
                          type="button"
                          disabled={Boolean(saved)}
                          onClick={() => setDraft(question.id, letter)}
                          data-quiz-option={letter}
                          className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm leading-relaxed transition ${
                            isCorrectOption
                              ? "border-sage/60 bg-sage/10 text-ink"
                              : isWrongSelected
                                ? "border-danger/50 bg-danger/10 text-ink"
                                : selected
                                  ? "border-accent/60 bg-accent/5 text-ink"
                                  : "border-line bg-paper/40 text-ink hover:border-accent/40 hover:bg-card"
                          } disabled:cursor-default`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold ${
                              selected || isCorrectOption
                                ? "border-accent bg-accent text-white"
                                : "border-line bg-card text-ink-soft"
                            }`}
                          >
                            {letter}
                          </span>
                          <RichContent
                            content={option}
                            compact
                            inline
                            className="min-w-0 text-sm leading-relaxed"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    value={draft}
                    onChange={(event) => setDraft(question.id, event.target.value)}
                    disabled={Boolean(saved)}
                    rows={2}
                    placeholder="输入你的答案…"
                    data-quiz-short-input="true"
                    className="w-full resize-none rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-soft/70 focus:border-accent focus:outline-none disabled:cursor-default disabled:bg-paper-deep/40 disabled:text-ink-soft"
                  />
                )}

                {!saved ? (
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => submitQuestion(question)}
                      disabled={!draft.trim()}
                      data-quiz-submit="true"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:bg-paper-deep disabled:text-ink-soft/60"
                    >
                      提交答案
                    </button>
                    {isSingle ? (
                      <span className="text-[11px] text-ink-soft">选择后提交即可批改</span>
                    ) : (
                      <span className="text-[11px] text-ink-soft">系统会按参考答案自动批改</span>
                    )}
                  </div>
                ) : (
                  <div
                    className={`mt-3 rounded-xl border px-3.5 py-3 ${
                      saved.correct
                        ? "border-sage/40 bg-sage/10"
                        : "border-danger/30 bg-danger/5"
                    }`}
                    data-quiz-result={saved.correct ? "correct" : "wrong"}
                  >
                    <p
                      className={`flex items-center gap-1.5 text-sm font-medium ${
                        saved.correct ? "text-[#3f5f4e]" : "text-danger"
                      }`}
                    >
                      {saved.correct ? (
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                      )}
                      {saved.correct ? "回答正确" : "回答错误"}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-1 text-xs leading-relaxed text-ink-soft">
                      <span className="font-medium text-ink">
                        {isSingle ? "正确答案：" : "参考答案："}
                      </span>
                      <RichContent
                        content={
                          isSingle
                            ? `${question.answer}. ${
                                question.options[question.answer.charCodeAt(0) - 65] ?? ""
                              }`
                            : question.answer
                        }
                        compact
                        inline
                        className="text-xs leading-relaxed text-ink-soft"
                      />
                    </div>
                    {question.explanation ? (
                      <div className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-ink-soft">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-ink">解析：</span>
                          <RichContent
                            content={question.explanation}
                            compact
                            inline
                            className="text-xs leading-relaxed text-ink-soft"
                          />
                        </div>
                      </div>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => retryQuestion(question.id)}
                      className="mt-2.5 inline-flex items-center gap-1 rounded-lg border border-line bg-card px-2.5 py-1.5 text-[11px] text-ink transition hover:border-accent/40 hover:text-accent"
                      data-quiz-retry-question="true"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      重做本题
                    </button>
                  </div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

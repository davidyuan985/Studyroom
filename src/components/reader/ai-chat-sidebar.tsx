"use client";

import {
  BookOpen,
  Loader2,
  MessageCircle,
  Quote,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RichContent } from "@/components/content/rich-content";

type QaCitation = {
  index: number;
  chunkIndex: number;
  snippet: string;
  position: number;
};

type ChatMode = "online" | "offline";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: QaCitation[];
  notice?: string;
  mode?: ChatMode;
  followUps?: string[];
};

type AiConfig = {
  configured: boolean;
  mode: ChatMode;
  contextChars: number;
  maxQuestionChars: number;
  model: string | null;
};

const FALLBACK_QUESTIONS = [
  "这份资料的核心要点是什么？",
  "请帮我梳理资料中的关键概念。",
  "请总结资料的主要内容。",
];

function createMessageId(): string {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function ModeBadge({ mode, config }: { mode: ChatMode | null; config: AiConfig | null }) {
  if (mode === "online") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2 py-0.5 text-[11px] font-medium text-[#4f6f5e]">
        <Sparkles className="h-3 w-3" aria-hidden="true" />
        在线模型
      </span>
    );
  }
  if (mode === "offline") {
    return (
      <span className="rounded-full bg-gold/25 px-2 py-0.5 text-[11px] font-medium text-[#7a5c22]">
        本地演示
      </span>
    );
  }
  return (
    <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[11px] text-ink-soft">
      {config ? "准备中" : "检测中"}
    </span>
  );
}

type ChatPanelProps = {
  resourceTitle: string;
  hasText: boolean;
  suggestions: string[];
  messages: ChatMessage[];
  loading: boolean;
  error: string | null;
  input: string;
  onInputChange: (value: string) => void;
  onSend: (question: string) => void;
  onClear: () => void;
  mode: ChatMode | null;
  config: AiConfig | null;
  maxQuestionChars: number;
  currentPage?: number;
  pageCount?: number;
  onClose?: () => void;
};

function ChatPanel({
  resourceTitle,
  hasText,
  suggestions,
  messages,
  loading,
  error,
  input,
  onInputChange,
  onSend,
  onClear,
  mode,
  config,
  maxQuestionChars,
  currentPage,
  pageCount,
  onClose,
}: ChatPanelProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [messages, loading]);

  const safePageCount =
    typeof pageCount === "number" && Number.isFinite(pageCount) && pageCount >= 1
      ? Math.floor(pageCount)
      : null;
  const safeCurrentPage =
    safePageCount !== null &&
    typeof currentPage === "number" &&
    Number.isFinite(currentPage) &&
    currentPage >= 1
      ? Math.min(Math.floor(currentPage), safePageCount)
      : null;
  const lastAssistantId = [...messages].reverse().find((message) => message.role === "assistant")?.id;

  const offlineHint =
    mode === "offline"
      ? config && !config.configured
        ? "未配置外部 AI API Key，当前使用本地离线演示回答；配置 AI_API_KEY 后可启用在线模型。"
        : config?.configured
          ? "AI 服务暂时不可用，当前使用本地离线演示回答。"
          : "当前使用本地离线演示回答。"
      : null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-card">
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-accent">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="font-serif text-base font-semibold text-ink">资料问答</h2>
              <ModeBadge mode={mode} config={config} />
              {safeCurrentPage !== null && safePageCount !== null ? (
                <span
                  data-current-page-badge="true"
                  className="inline-flex items-center rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-ink-soft"
                >
                  第 {safeCurrentPage} / {safePageCount} 页 · 优先结合当前页
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-ink-soft" title={resourceTitle}>
              {resourceTitle}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onClear}
            disabled={messages.length === 0 || loading}
            title="清空对话"
            aria-label="清空对话"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-paper-deep hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              title="关闭"
              aria-label="关闭资料问答"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-paper-deep hover:text-ink lg:hidden"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {offlineHint ? (
          <div className="mb-3 rounded-xl border border-gold/30 bg-gold/15 px-3 py-2 text-[11px] leading-relaxed text-[#7a5c22]">
            {offlineHint}
          </div>
        ) : null}

        {messages.length === 0 && !loading ? (
          <div className="flex h-full flex-col items-center justify-center px-3 py-6 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-deep text-accent">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium text-ink">基于当前资料提问</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-soft">
              回答只使用这份资料的预提取正文，并标注引用来源片段。
            </p>
            {hasText ? (
              <div className="mt-4 w-full space-y-2">
                {suggestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => onSend(question)}
                    disabled={loading}
                    data-quick-question="true"
                    className="w-full rounded-xl border border-line bg-paper/50 px-3 py-2.5 text-left text-xs leading-relaxed text-ink transition hover:border-accent/40 hover:bg-card hover:text-accent disabled:opacity-50"
                  >
                    {question}
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-paper-deep/70 px-3 py-2 text-xs text-ink-soft">
                该资料暂无可用于问答的正文内容
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((message) =>
              message.role === "user" ? (
                <div key={message.id} data-chat-message="user" className="flex justify-end">
                  <div className="max-w-[86%] rounded-2xl rounded-br-md bg-accent px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm">
                    <p className="whitespace-pre-wrap break-words">{message.content}</p>
                  </div>
                </div>
              ) : (
                <div key={message.id} data-chat-message="assistant" className="flex justify-start">
                  <div className="w-full rounded-2xl rounded-bl-md border border-line bg-paper/60 px-3.5 py-3">
                    {message.notice ? (
                      <div className="mb-2 rounded-lg bg-gold/20 px-2.5 py-1.5 text-[11px] leading-relaxed text-[#7a5c22]">
                        {message.notice}
                      </div>
                    ) : null}
                    <RichContent
                      content={message.content}
                      className="break-words text-sm leading-relaxed text-ink"
                    />

                    {message.citations && message.citations.length > 0 ? (
                      <div
                        data-chat-citations="true"
                        className="mt-3 space-y-2 border-t border-line/80 pt-2.5"
                      >
                        <p className="flex items-center gap-1 text-[11px] font-medium text-ink-soft">
                          <Quote className="h-3 w-3" aria-hidden="true" />
                          引用片段
                        </p>
                        {message.citations.map((citation) => (
                          <div
                            key={`${message.id}-${citation.index}-${citation.chunkIndex}`}
                            className="rounded-lg border border-line bg-card px-2.5 py-2"
                          >
                            <div className="flex items-start gap-2">
                              <span className="mt-0.5 shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] font-semibold text-accent-deep">
                                [{citation.index}]
                              </span>
                              <p className="min-w-0 text-xs leading-relaxed text-ink-soft">
                                {citation.snippet}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {message.id === lastAssistantId &&
                    !loading &&
                    message.followUps &&
                    message.followUps.length > 0 ? (
                      <div
                        data-chat-follow-ups="true"
                        className="mt-3 space-y-1.5 border-t border-line/80 pt-2.5"
                      >
                        <p className="flex items-center gap-1 text-[11px] font-medium text-ink-soft">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          继续追问
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {message.followUps.map((question) => (
                            <button
                              key={question}
                              type="button"
                              onClick={() => onSend(question)}
                              disabled={loading}
                              data-follow-up-question="true"
                              className="rounded-full border border-line bg-card px-2.5 py-1.5 text-left text-[11px] leading-relaxed text-ink transition hover:border-accent/40 hover:bg-paper hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {question}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              ),
            )}

            {loading ? (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-md border border-line bg-paper/60 px-3.5 py-2.5 text-xs text-ink-soft">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  正在基于资料片段整理回答…
                </div>
              </div>
            ) : null}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error ? (
        <div className="mx-3 mb-2 rounded-xl border border-danger/20 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger">
          {error}
        </div>
      ) : null}

      <form
        className="border-t border-line bg-paper/40 p-3"
        onSubmit={(event) => {
          event.preventDefault();
          onSend(input);
        }}
      >
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(event) => onInputChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                onSend(input);
              }
            }}
            rows={2}
            maxLength={maxQuestionChars}
            disabled={!hasText || loading}
            placeholder={
              hasText ? "输入你的问题，按 Enter 发送…" : "该资料暂无正文，无法问答"
            }
            className="min-h-[52px] flex-1 resize-none rounded-xl border border-line bg-card px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-soft/70 focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:bg-paper-deep/50"
          />
          <button
            type="submit"
            disabled={!hasText || loading || !input.trim()}
            aria-label="发送问题"
            className="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-accent text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:bg-paper-deep disabled:text-ink-soft/60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-ink-soft">
          <span>Enter 发送 · Shift+Enter 换行</span>
          {input.length > 0 ? (
            <span>
              {input.length}/{maxQuestionChars}
            </span>
          ) : null}
        </div>
      </form>
    </div>
  );
}

export function AiChatSidebar({
  resourceId,
  resourceTitle,
  hasText,
  suggestions = FALLBACK_QUESTIONS,
  currentPage,
  pageCount,
}: {
  resourceId: string;
  resourceTitle: string;
  hasText: boolean;
  suggestions?: string[];
  currentPage?: number;
  pageCount?: number;
}) {
  const [config, setConfig] = useState<AiConfig | null>(null);
  const [mode, setMode] = useState<ChatMode | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/config", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("config failed");
        const data = (await response.json()) as AiConfig;
        if (!cancelled) {
          setConfig(data);
          setMode(data.mode);
        }
      })
      .catch(() => {
        if (!cancelled) setMode("offline");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen]);

  const maxQuestionChars = config?.maxQuestionChars ?? 500;

  async function sendQuestion(raw: string) {
    if (!hasText || loading) return;
    const question = raw.trim();
    if (!question) return;
    if (question.length > maxQuestionChars) {
      setError(`问题不能超过 ${maxQuestionChars} 个字`);
      return;
    }

    const history = messages.slice(-6).map((message) => ({
      role: message.role,
      content: message.content.slice(0, 1500),
    }));
    const userMessage: ChatMessage = {
      id: createMessageId(),
      role: "user",
      content: question,
    };

    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    setError(null);
    setLoading(true);

    try {
      const response = await fetch(`/api/resources/${resourceId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, history, currentPage }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            answer?: unknown;
            citations?: unknown;
            notice?: unknown;
            mode?: unknown;
            followUps?: unknown;
            error?: unknown;
          }
        | null;

      if (!response.ok) {
        const message =
          data && typeof data.error === "string" ? data.error : "提问失败，请稍后再试";
        throw new Error(message);
      }

      const answerMode: ChatMode = data?.mode === "online" ? "online" : "offline";
      const citations = Array.isArray(data?.citations)
        ? (data.citations as QaCitation[]).filter(
            (item) =>
              typeof item === "object" &&
              item !== null &&
              typeof item.snippet === "string" &&
              typeof item.index === "number",
          )
        : [];
      const followUps = Array.isArray(data?.followUps)
        ? (data.followUps as unknown[])
            .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
            .map((item) => item.trim())
            .slice(0, 3)
        : [];
      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: "assistant",
        content: typeof data?.answer === "string" ? data.answer : "",
        citations,
        notice: typeof data?.notice === "string" ? data.notice : undefined,
        mode: answerMode,
        followUps: followUps.length > 0 ? followUps : undefined,
      };

      setMessages((previous) => [...previous, assistantMessage]);
      setMode(answerMode);
    } catch (sendError) {
      setMessages((previous) => previous.filter((item) => item.id !== userMessage.id));
      setInput(question);
      setError(sendError instanceof Error ? sendError.message : "提问失败，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  function clearConversation() {
    if (loading) return;
    setMessages([]);
    setError(null);
  }

  const quickQuestions = suggestions.length > 0 ? suggestions : FALLBACK_QUESTIONS;

  const panelProps: ChatPanelProps = {
    resourceTitle,
    hasText,
    suggestions: quickQuestions,
    messages,
    loading,
    error,
    input,
    onInputChange: setInput,
    onSend: (question) => {
      void sendQuestion(question);
    },
    onClear: clearConversation,
    mode,
    config,
    maxQuestionChars,
    currentPage,
    pageCount,
  };

  return (
    <>
      <aside
        aria-label="AI 资料问答"
        className="hidden lg:sticky lg:top-6 lg:block lg:h-[calc(100vh-3rem)] lg:max-h-[780px] lg:min-h-[520px] lg:self-start lg:overflow-hidden lg:rounded-2xl lg:border lg:border-line lg:bg-card lg:shadow-sm"
      >
        <ChatPanel {...panelProps} />
      </aside>

      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-3 text-sm font-medium text-white shadow-lg shadow-accent/25 transition hover:bg-accent-deep lg:hidden"
      >
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        资料问答
      </button>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="关闭资料问答"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-black/35"
          />
          <div className="absolute inset-x-0 bottom-0 flex h-[85vh] max-h-[720px] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-card shadow-2xl">
            <ChatPanel {...panelProps} onClose={() => setMobileOpen(false)} />
          </div>
        </div>
      ) : null}
    </>
  );
}

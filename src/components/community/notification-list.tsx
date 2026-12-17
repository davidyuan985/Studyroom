"use client";

import { AtSign, BellOff, CheckCheck, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SerializedNotification } from "@/lib/community/queries";
import { formatDateTime } from "@/lib/format";
import { EmptyState } from "@/components/ui/empty-state";

export function NotificationList({
  initialItems,
  initialUnreadCount,
}: {
  initialItems: SerializedNotification[];
  initialUnreadCount: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    setError(null);
    try {
      const response = await fetch("/api/notifications/read-all", {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "操作失败，请稍后再试");
      }
      const now = new Date().toISOString();
      setItems((current) =>
        current.map((item) => (item.readAt ? item : { ...item, readAt: now })),
      );
      setUnreadCount(0);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败，请稍后再试");
    } finally {
      setMarkingAll(false);
    }
  };

  const openNotification = async (item: SerializedNotification) => {
    if (pendingId) return;
    const targetHref = item.topicId
      ? `/community/${item.topicId}${
          item.commentId ? `#comment-${item.commentId}` : ""
        }`
      : null;

    if (item.readAt) {
      if (targetHref) router.push(targetHref);
      return;
    }

    setPendingId(item.id);
    setError(null);
    try {
      const response = await fetch(`/api/notifications/${item.id}/read`, {
        method: "POST",
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "操作失败，请稍后再试");
      }
      const now = new Date().toISOString();
      setItems((current) =>
        current.map((entry) =>
          entry.id === item.id ? { ...entry, readAt: now } : entry,
        ),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      if (targetHref) {
        router.push(targetHref);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败，请稍后再试");
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          未读通知{" "}
          <span className="font-semibold text-ink">{unreadCount}</span> 条
        </p>
        <button
          type="button"
          onClick={markAllRead}
          disabled={markingAll || unreadCount === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2 text-xs font-medium text-ink transition hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-50"
        >
          {markingAll ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {markingAll ? "处理中…" : "全部标为已读"}
        </button>
      </div>

      {error ? (
        <p
          role="alert"
          className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon={BellOff}
          title="还没有消息通知"
          description="当有同学在话题或回复里 @你 时，会在这里收到提醒。"
          action={
            <Link
              href="/community"
              className="inline-flex items-center rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep"
            >
              去互助社区看看
            </Link>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => {
            const unread = !item.readAt;
            const pending = pendingId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => openNotification(item)}
                disabled={pending}
                className={`group flex w-full items-start gap-3 rounded-2xl border p-4 text-left shadow-sm transition disabled:cursor-wait ${
                  unread
                    ? "border-accent/35 bg-card hover:border-accent/60 hover:shadow-md"
                    : "border-line bg-card/65 hover:border-accent/30"
                }`}
              >
                <span
                  className={`relative mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    unread
                      ? "bg-accent/15 text-accent"
                      : "bg-paper-deep text-ink-soft"
                  }`}
                >
                  {item.actor.displayName.slice(0, 1)}
                  {unread ? (
                    <span
                      className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-card bg-danger"
                      aria-hidden="true"
                    />
                  ) : null}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-sm font-medium text-ink">
                      <AtSign className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                      {item.title}
                    </span>
                    {unread ? (
                      <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[10px] font-medium text-danger">
                        未读
                      </span>
                    ) : (
                      <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] text-ink-soft">
                        已读
                      </span>
                    )}
                  </span>
                  <span className="mt-1 block whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-soft">
                    {item.content}
                  </span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft/80">
                    <span>{formatDateTime(item.createdAt)}</span>
                    {item.topicTitle ? (
                      <span className="truncate">来自话题：{item.topicTitle}</span>
                    ) : null}
                  </span>
                </span>

                <span className="mt-1 flex shrink-0 items-center text-ink-soft/70 transition group-hover:text-accent">
                  {pending ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

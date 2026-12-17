"use client";

import { Bell, BellRing } from "lucide-react";
import { useState, useTransition } from "react";

type FollowButtonProps = {
  endpoint: string;
  initialFollowing: boolean;
  initialCount: number;
  onChange?: (isFollowing: boolean, followerCount: number) => void;
  size?: "sm" | "md";
};

export function FollowButton({
  endpoint,
  initialFollowing,
  initialCount,
  onChange,
  size = "md",
}: FollowButtonProps) {
  const [isFollowing, setIsFollowing] = useState(initialFollowing);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleClick = () => {
    if (pending) return;
    const nextFollowing = !isFollowing;
    const optimisticCount = Math.max(0, count + (nextFollowing ? 1 : -1));
    setIsFollowing(nextFollowing);
    setCount(optimisticCount);
    setError(null);

    startTransition(async () => {
      try {
        const response = await fetch(endpoint, {
          method: nextFollowing ? "POST" : "DELETE",
        });
        const data = (await response.json().catch(() => null)) as
          | { isFollowing?: boolean; followerCount?: number; error?: string }
          | null;
        if (!response.ok || !data) {
          throw new Error(data?.error ?? "关注操作失败");
        }
        const finalFollowing = Boolean(data.isFollowing);
        const finalCount = data.followerCount ?? optimisticCount;
        setIsFollowing(finalFollowing);
        setCount(finalCount);
        onChange?.(finalFollowing, finalCount);
      } catch (err) {
        setIsFollowing(!nextFollowing);
        setCount(count);
        setError(err instanceof Error ? err.message : "关注操作失败");
      }
    });
  };

  const iconSize = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isFollowing}
        aria-label={isFollowing ? "取消关注" : "关注"}
        title={error ?? undefined}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
          isFollowing
            ? "border-accent/50 bg-accent/10 text-accent-deep"
            : "border-line bg-card text-ink-soft hover:border-accent/50 hover:text-accent"
        }`}
      >
        {isFollowing ? (
          <BellRing className={iconSize} aria-hidden="true" />
        ) : (
          <Bell className={iconSize} aria-hidden="true" />
        )}
        {isFollowing ? "已关注" : "关注"}
        <span className="rounded-full bg-paper-deep px-1.5 py-0.5 text-[11px] text-ink-soft">
          {count}
        </span>
      </button>
      {error ? (
        <span className="mt-1 text-[11px] text-danger">{error}</span>
      ) : null}
    </span>
  );
}

"use client";

import { Star } from "lucide-react";
import { useState, useTransition } from "react";

type FavoriteButtonProps = {
  resourceId: string;
  initialFavorite: boolean;
  initialCount: number;
  onFavoriteChange?: (
    resourceId: string,
    isFavorite: boolean,
    favoriteCount: number,
  ) => void;
  size?: "sm" | "md";
};

export function FavoriteButton({
  resourceId,
  initialFavorite,
  initialCount,
  onFavoriteChange,
  size = "sm",
}: FavoriteButtonProps) {
  const [isFavorite, setIsFavorite] = useState(initialFavorite);
  const [count, setCount] = useState(initialCount);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleClick = () => {
    if (pending) return;
    const nextFavorite = !isFavorite;
    const optimisticCount = Math.max(0, count + (nextFavorite ? 1 : -1));

    setIsFavorite(nextFavorite);
    setCount(optimisticCount);
    setError(null);

    startTransition(async () => {
      try {
        const response = await fetch(`/api/resources/${resourceId}/favorite`, {
          method: nextFavorite ? "POST" : "DELETE",
        });
        const data = (await response.json().catch(() => null)) as
          | { isFavorite?: boolean; favoriteCount?: number; error?: string }
          | null;
        if (!response.ok || !data) {
          throw new Error(data?.error ?? "收藏操作失败");
        }
        const finalFavorite = Boolean(data.isFavorite);
        const finalCount = data.favoriteCount ?? optimisticCount;
        setIsFavorite(finalFavorite);
        setCount(finalCount);
        onFavoriteChange?.(resourceId, finalFavorite, finalCount);
      } catch (err) {
        setIsFavorite(!nextFavorite);
        setCount(count);
        setError(err instanceof Error ? err.message : "收藏操作失败");
      }
    });
  };

  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? "取消收藏" : "收藏资料"}
        title={error ?? (isFavorite ? "取消收藏" : "收藏资料")}
        className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
          isFavorite
            ? "border-gold/60 bg-gold/20 text-accent-deep"
            : "border-line bg-paper/60 text-ink-soft hover:border-gold/50 hover:text-accent-deep"
        }`}
      >
        <Star
          className={iconSize}
          aria-hidden="true"
          fill={isFavorite ? "currentColor" : "none"}
        />
        <span>{count}</span>
      </button>
      {error ? (
        <span className="mt-1 max-w-[140px] text-right text-[11px] text-danger">
          {error}
        </span>
      ) : null}
    </span>
  );
}

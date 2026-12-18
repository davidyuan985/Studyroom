"use client";

import {
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  RotateCcw,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ResourceAssetDto } from "@/lib/library/queries";
import { ImageGroupViewer } from "./image-group-viewer";
import { PdfViewer } from "./pdf-viewer";
import { TextViewer } from "./text-viewer";

export type ReaderFormat = "PDF" | "TXT" | "DOCX" | "MARKDOWN" | "HTML" | "IMAGES";

type ResourceReaderProps = {
  resourceId: string;
  format: ReaderFormat;
  pageCount: number;
  initialPage: number;
  assets: ResourceAssetDto[];
  extractedText: string;
  onPageChange?: (page: number) => void;
};

export function ResourceReader({
  resourceId,
  format,
  pageCount,
  initialPage,
  assets,
  extractedText,
  onPageChange,
}: ResourceReaderProps) {
  const safeInitial = Math.min(Math.max(1, initialPage), Math.max(1, pageCount));
  const [page, setPage] = useState(safeInitial);
  const [inputPage, setInputPage] = useState(String(safeInitial));
  const [effectivePageCount, setEffectivePageCount] = useState(
    Math.max(1, pageCount),
  );
  const [pageError, setPageError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const hasInteractedRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const onPageChangeRef = useRef(onPageChange);

  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  useEffect(() => {
    onPageChangeRef.current?.(page);
  }, [page]);

  const saveProgress = useCallback(
    async (target: number) => {
      setSaving(true);
      setSaveError(null);
      try {
        const response = await fetch(`/api/resources/${resourceId}/progress`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currentPage: target }),
        });
        if (!response.ok) {
          throw new Error("save failed");
        }
        setSavedAt(
          new Date().toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        );
      } catch {
        setSaveError("进度保存失败，请检查网络");
      } finally {
        setSaving(false);
      }
    },
    [resourceId],
  );

  useEffect(() => {
    if (!hasInteractedRef.current) return;
    const timer = window.setTimeout(() => {
      void saveProgress(page);
    }, 600);
    return () => window.clearTimeout(timer);
  }, [page, saveProgress]);

  const handlePageCount = useCallback(
    (count: number) => {
      const safe = Math.max(1, count);
      setEffectivePageCount(safe);
      if (page > safe) {
        setPage(safe);
        setInputPage(String(safe));
      }
    },
    [page],
  );

  const goToPage = (target: number) => {
    const total = Math.max(1, effectivePageCount);
    if (!Number.isFinite(target) || target < 1 || target > total) {
      setInputPage(String(page));
      setPageError(`页码超出范围，已重置为第 ${page} 页`);
      return;
    }
    setPageError(null);
    setInputPage(String(target));
    if (target === page) return;
    hasInteractedRef.current = true;
    setPage(target);
  };

  const commitInput = () => {
    const trimmed = inputPage.trim();
    if (!/^\d+$/.test(trimmed)) {
      goToPage(Number.NaN);
      return;
    }
    goToPage(Number.parseInt(trimmed, 10));
  };

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    if (window.getSelection()?.toString()) {
      touchStartRef.current = null;
      return;
    }
    const touch = event.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // 移动端左右滑动翻页：横向位移足够大且明显大于纵向滚动
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    if (dx < 0) {
      if (page < effectivePageCount) goToPage(page + 1);
    } else if (page > 1) {
      goToPage(page - 1);
    }
  };

  if (assets.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-start gap-2 rounded-2xl border border-dashed border-line bg-card px-4 py-3 text-sm text-ink-soft">
          <CloudUpload className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          该资料暂无可用原文件，以下为上传时提取的正文内容。
        </div>
        <article
          className="reader-prose rounded-2xl border border-line bg-card px-5 py-6 shadow-sm sm:px-8 sm:py-8"
          data-testid="reader-fallback"
        >
          <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
            {extractedText || "暂无正文内容"}
          </pre>
        </article>
      </div>
    );
  }

  const showRestored = safeInitial > 1 && page === safeInitial;

  return (
    <div className="space-y-4">
      {showRestored ? (
        <div
          className="flex items-center gap-2 rounded-xl border border-gold/50 bg-gold/15 px-4 py-2.5 text-sm text-accent-deep"
          data-testid="restored-notice"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          已恢复上次阅读进度：第 {safeInitial} 页
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => goToPage(page - 1)}
            disabled={page <= 1}
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line px-3 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            上一页
          </button>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              commitInput();
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              inputMode="numeric"
              aria-label="页码"
              value={inputPage}
              onChange={(event) => setInputPage(event.target.value)}
              onBlur={commitInput}
              className="w-16 rounded-xl border border-line bg-card px-2 py-1.5 text-center text-sm text-ink outline-none transition focus:border-accent/60"
            />
            <span className="text-sm text-ink-soft">
              / 共 {effectivePageCount} 页
            </span>
          </form>

          <button
            type="button"
            onClick={() => goToPage(page + 1)}
            disabled={page >= effectivePageCount}
            className="inline-flex min-h-10 items-center gap-1 rounded-xl border border-line px-3 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一页
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div
          className="text-xs text-ink-soft"
          data-testid="save-status"
          aria-live="polite"
        >
          {saving ? (
            "保存中…"
          ) : saveError ? (
            <span className="text-danger">{saveError}</span>
          ) : savedAt ? (
            `已保存进度（${savedAt}）`
          ) : (
            "进度将自动保存"
          )}
        </div>
      </div>

      {pageError ? (
        <p className="text-xs text-danger" role="status">
          {pageError}
        </p>
      ) : null}

      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="touch-pan-y select-text"
      >
        {format === "PDF" ? (
          <PdfViewer
            resourceId={resourceId}
            page={page}
            onPageCount={handlePageCount}
          />
        ) : format === "IMAGES" ? (
          <ImageGroupViewer
            resourceId={resourceId}
            page={page}
            assets={assets}
          />
        ) : (
          <TextViewer
            resourceId={resourceId}
            page={page}
            onPageCount={handlePageCount}
          />
        )}
        <p className="mt-2 text-center text-[11px] text-ink-soft md:hidden">
          左右滑动可翻页
        </p>
      </div>
    </div>
  );
}

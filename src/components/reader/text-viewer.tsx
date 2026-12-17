"use client";

import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type TextViewerProps = {
  resourceId: string;
  page: number;
  onPageCount: (count: number) => void;
};

type ContentState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; pages: string[]; pageCount: number };

export function TextViewer({
  resourceId,
  page,
  onPageCount,
}: TextViewerProps) {
  const [state, setState] = useState<ContentState>({ status: "loading" });
  const [retryToken, setRetryToken] = useState(0);
  const onPageCountRef = useRef(onPageCount);

  useEffect(() => {
    onPageCountRef.current = onPageCount;
  }, [onPageCount]);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        const response = await fetch(`/api/resources/${resourceId}/content`, {
          cache: "no-store",
        });
        const data = (await response.json().catch(() => null)) as
          | { pages?: string[]; pageCount?: number; error?: string }
          | null;
        if (!response.ok || !data || !Array.isArray(data.pages)) {
          throw new Error(data?.error ?? "正文加载失败");
        }
        if (cancelled) return;
        const pageCount = data.pageCount ?? data.pages.length ?? 1;
        setState({
          status: "ready",
          pages: data.pages,
          pageCount: Math.max(1, pageCount),
        });
        onPageCountRef.current(Math.max(1, pageCount));
      } catch (err) {
        if (cancelled) return;
        setState({
          status: "error",
          message: err instanceof Error ? err.message : "正文加载失败",
        });
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [resourceId, retryToken]);

  if (state.status === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-card px-4 py-16 text-sm text-ink-soft">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        正在加载正文…
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-4 py-14 text-center">
        <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
        <p className="text-sm text-ink">{state.message}</p>
        <button
          type="button"
          onClick={() => {
            setState({ status: "loading" });
            setRetryToken((token) => token + 1);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          重新加载
        </button>
      </div>
    );
  }

  const html = state.pages[page - 1] ?? state.pages[0] ?? "";

  return (
    <article
      className="reader-prose min-h-[240px] rounded-2xl border border-line bg-card px-5 py-6 shadow-sm sm:px-8 sm:py-8"
      data-testid="reader-content"
      // 服务端已通过白名单清洗并分页，可安全渲染
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

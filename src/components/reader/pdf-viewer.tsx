"use client";

import { AlertCircle, Loader2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";

type PdfViewerProps = {
  resourceId: string;
  page: number;
  onPageCount: (count: number) => void;
};

export function PdfViewer({ resourceId, page, onPageCount }: PdfViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<PDFDocumentProxy | null>(null);
  const onPageCountRef = useRef(onPageCount);

  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    onPageCountRef.current = onPageCount;
  }, [onPageCount]);

  useEffect(() => {
    let cancelled = false;
    let task: ReturnType<
      typeof import("pdfjs-dist")["getDocument"]
    > | null = null;

    const load = async () => {
      setReady(false);
      setError(false);
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf/pdf.worker.min.mjs";
        task = pdfjs.getDocument({ url: `/api/resources/${resourceId}/file` });
        const doc = await task.promise;
        if (cancelled) return;
        docRef.current = doc;
        onPageCountRef.current(doc.numPages);
        setReady(true);
      } catch {
        if (!cancelled) setError(true);
      }
    };

    void load();

    return () => {
      cancelled = true;
      docRef.current = null;
      if (task) {
        void task.destroy().catch(() => undefined);
      }
    };
  }, [resourceId, retryToken]);

  useEffect(() => {
    if (!ready) return;
    const doc = docRef.current;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!doc || !canvas || !container) return;

    let cancelled = false;
    let renderTask: RenderTask | null = null;

    const render = async () => {
      try {
        const target = Math.min(Math.max(1, page), doc.numPages);
        const pdfPage = await doc.getPage(target);
        if (cancelled) return;

        const baseViewport = pdfPage.getViewport({ scale: 1 });
        const containerWidth = Math.max(260, container.clientWidth || 800);
        const cssScale = containerWidth / baseViewport.width;
        const dpr = window.devicePixelRatio || 1;
        const viewport = pdfPage.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        renderTask = pdfPage.render({ canvas, viewport });
        await renderTask.promise;
      } catch (err) {
        if (cancelled) return;
        const name = (err as { name?: string } | null)?.name;
        if (name === "RenderingCancelledException") return;
        setError(true);
      }
    };

    void render();

    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // 忽略取消渲染时的异常
      }
    };
  }, [page, ready]);

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-card px-4 py-14 text-center">
        <AlertCircle className="h-6 w-6 text-danger" aria-hidden="true" />
        <p className="text-sm text-ink">PDF 加载失败，请下载后查看</p>
        <button
          type="button"
          onClick={() => setRetryToken((token) => token + 1)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          重试
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-2xl border border-line bg-paper-deep/50 p-2 shadow-sm sm:p-3"
    >
      {!ready ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-ink-soft">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          正在加载 PDF…
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        data-testid="pdf-canvas"
        className={`mx-auto block max-w-full rounded-lg bg-white shadow-sm ${
          ready ? "" : "hidden"
        }`}
      />
    </div>
  );
}

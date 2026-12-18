"use client";

import { Eye, Loader2, NotebookPen, Pencil, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RichContent } from "@/components/content/rich-content";
import type { StudioArtifactDto } from "./types";

function getStoredNoteText(artifact: StudioArtifactDto | null): string {
  if (!artifact || artifact.content === null) return "";
  const content = artifact.content as { text?: unknown };
  return typeof content.text === "string" ? content.text : "";
}

export function NoteEditor({
  artifact,
  loading,
  onSaved,
  onEnsureNote,
}: {
  artifact: StudioArtifactDto | null;
  loading: boolean;
  onSaved: (artifact: StudioArtifactDto) => void;
  onEnsureNote: () => void;
}) {
  const initialText = getStoredNoteText(artifact);
  const [text, setText] = useState(initialText);
  const [viewMode, setViewMode] = useState<"preview" | "edit">(
    initialText.trim().length > 0 ? "preview" : "edit",
  );
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const artifactRef = useRef(artifact);
  const onSavedRef = useRef(onSaved);
  const latestTextRef = useRef(initialText);
  const savedTextRef = useRef(initialText);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    artifactRef.current = artifact;
    onSavedRef.current = onSaved;
  }, [artifact, onSaved]);

  useEffect(() => {
    if (viewMode !== "edit") return;
    const frame = requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [viewMode]);

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    },
    [],
  );

  const saveNote = async (value: string) => {
    const current = artifactRef.current;
    if (!current) return;
    if (value === savedTextRef.current) {
      setDirty(false);
      setStatus("saved");
      return;
    }
    setStatus("saving");
    setError(null);
    try {
      const response = await fetch(`/api/studio/artifacts/${current.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: { text: value } }),
      });
      const data = (await response.json().catch(() => null)) as
        | { artifact?: StudioArtifactDto; error?: unknown }
        | null;
      if (!response.ok) {
        const message =
          data && typeof data.error === "string" ? data.error : "保存失败，请稍后重试";
        throw new Error(message);
      }
      savedTextRef.current = value;
      if (data?.artifact) onSavedRef.current(data.artifact);
      if (latestTextRef.current === value) {
        setDirty(false);
        setStatus("saved");
        setSavedAt(new Date());
      } else {
        setDirty(true);
        setStatus("idle");
      }
    } catch (saveError) {
      setStatus("error");
      setError(saveError instanceof Error ? saveError.message : "保存失败，请稍后重试");
    }
  };

  const handleChange = (value: string) => {
    setText(value);
    latestTextRef.current = value;
    const changed = value !== savedTextRef.current;
    setDirty(changed);
    setError(null);
    if (!changed) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setStatus("idle");
      return;
    }
    if (status !== "saving") setStatus("idle");
    if (timerRef.current) clearTimeout(timerRef.current);
    if (artifactRef.current) {
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        void saveNote(value);
      }, 800);
    }
  };

  const handleManualSave = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    void saveNote(latestTextRef.current);
  };

  return (
    <div
      className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-line bg-card shadow-sm"
      data-note-editor="true"
    >
      <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-accent">
            <NotebookPen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-serif text-base font-semibold text-ink">学习笔记</h2>
            <p className="mt-0.5 text-[11px] text-ink-soft">随时记录，自动保存</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
              status === "error"
                ? "bg-danger/10 text-danger"
                : status === "saved" && !dirty
                  ? "bg-sage/15 text-[#4f6f5e]"
                  : dirty
                    ? "bg-gold/25 text-[#7a5c22]"
                    : "bg-paper-deep text-ink-soft"
            }`}
            data-note-status={status}
          >
            {status === "saving"
              ? "保存中…"
              : status === "error"
                ? "保存失败"
                : status === "saved" && !dirty
                  ? `已保存${savedAt ? ` ${savedAt.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}` : ""}`
                  : dirty
                    ? "有未保存修改"
                    : "编辑后自动保存"}
          </span>
          <div
            role="tablist"
            aria-label="笔记视图"
            className="inline-flex rounded-lg border border-line bg-paper-deep/70 p-0.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "preview"}
              data-note-mode="preview"
              onClick={() => setViewMode("preview")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                viewMode === "preview"
                  ? "bg-card text-accent-deep shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Eye className="h-3 w-3" aria-hidden="true" />
              预览
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === "edit"}
              data-note-mode="edit"
              onClick={() => setViewMode("edit")}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition ${
                viewMode === "edit"
                  ? "bg-card text-accent-deep shadow-sm"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              编辑
            </button>
          </div>
        </div>
      </div>

      {!artifact ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
          {loading ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
              <p className="mt-2 text-xs text-ink-soft">正在准备学习笔记…</p>
            </>
          ) : (
            <>
              <p className="text-sm text-ink-soft">学习笔记暂不可用</p>
              <button
                type="button"
                onClick={onEnsureNote}
                className="mt-3 rounded-xl border border-line px-3 py-1.5 text-xs text-ink transition hover:border-accent/40 hover:text-accent"
              >
                重新准备笔记
              </button>
            </>
          )}
        </div>
      ) : (
        <>
          {error ? (
            <div className="mx-3 mt-2 rounded-lg bg-danger/10 px-2.5 py-1.5 text-[11px] text-danger">
              {error}
            </div>
          ) : null}
          {viewMode === "preview" ? (
            <div
              className="min-h-0 flex-1 overflow-y-auto bg-paper/20 px-4 py-3"
              data-note-preview="true"
            >
              {text.trim() ? (
                <RichContent content={text} className="text-sm leading-relaxed text-ink" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
                  <p className="text-xs leading-relaxed text-ink-soft">
                    还没有笔记内容，切换到编辑开始记录吧。
                  </p>
                  <button
                    type="button"
                    onClick={() => setViewMode("edit")}
                    className="rounded-xl border border-line bg-card px-3 py-1.5 text-xs text-ink transition hover:border-accent/40 hover:text-accent"
                  >
                    开始编辑
                  </button>
                </div>
              )}
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={text}
              onChange={(event) => handleChange(event.target.value)}
              maxLength={50000}
              placeholder="在这里记录你的学习笔记、疑问与复习提醒…"
              className="min-h-0 flex-1 resize-none bg-paper/30 px-4 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-soft/60 focus:bg-card focus:outline-none"
              data-note-textarea="true"
            />
          )}
          <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-2">
            <span className="text-[10px] text-ink-soft">{text.length} / 50000 字</span>
            <button
              type="button"
              onClick={handleManualSave}
              disabled={!dirty || status === "saving"}
              aria-label="保存笔记"
              data-note-save="true"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:bg-paper-deep disabled:text-ink-soft/60"
            >
              {status === "saving" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              保存笔记
            </button>
          </div>
        </>
      )}
    </div>
  );
}

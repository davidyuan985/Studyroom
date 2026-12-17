"use client";

/* eslint-disable @next/next/no-img-element */

import {
  CalendarCheck,
  CheckCircle2,
  Eye,
  ImagePlus,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Trash2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import {
  CHECKIN_IMAGE_ACCEPT,
  CHECKIN_IMAGE_MIME_TYPES,
  MAX_CHECKIN_IMAGE_BYTES,
  MAX_CHECKIN_MINUTES,
  MAX_CHECKIN_NOTE_LENGTH,
} from "@/lib/checkin/constants";

export type CheckinFormValue = {
  id: string;
  note: string;
  minutes: number;
  visibility: "PUBLIC" | "PRIVATE";
  hasImage: boolean;
  imageUrl: string | null;
  updatedAt: string;
};

export function CheckinForm({
  initialCheckin,
  dateLabel,
}: {
  initialCheckin: CheckinFormValue | null;
  dateLabel: string;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saved, setSaved] = useState<CheckinFormValue | null>(initialCheckin);
  const [note, setNote] = useState(initialCheckin?.note ?? "");
  const [minutes, setMinutes] = useState(
    initialCheckin && initialCheckin.minutes > 0
      ? String(initialCheckin.minutes)
      : "",
  );
  const [visibility, setVisibility] = useState<"PUBLIC" | "PRIVATE">(
    initialCheckin?.visibility ?? "PUBLIC",
  );
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const displayedImage =
    previewUrl ?? (saved?.hasImage ? saved.imageUrl : null);
  const hasImageAfterSubmit =
    Boolean(file || previewUrl) || Boolean(saved?.hasImage && !removeImage);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setError(null);
    setSuccess(null);
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    const allowedMime = (
      CHECKIN_IMAGE_MIME_TYPES as readonly string[]
    ).includes(selected.type);
    const allowedName = /\.(jpe?g|png|webp)$/i.test(selected.name);
    if (!allowedMime && !allowedName) {
      setError("仅支持 JPG、PNG 或 WebP 格式的图片");
      event.target.value = "";
      return;
    }
    if (selected.size > MAX_CHECKIN_IMAGE_BYTES) {
      setError("打卡图片不能超过 5MB，请压缩后再上传");
      event.target.value = "";
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setRemoveImage(false);
  };

  const handleImageAction = () => {
    if (file || previewUrl) {
      setFile(null);
      setPreviewUrl(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (saved?.hasImage) {
      setRemoveImage((current) => !current);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);

    if (!note.trim() && !hasImageAfterSubmit) {
      setError("请至少填写学习心得或上传一张打卡图片");
      return;
    }

    const trimmedMinutes = minutes.trim();
    if (trimmedMinutes) {
      const parsed = Number(trimmedMinutes);
      if (
        !/^\d+$/.test(trimmedMinutes) ||
        parsed < 0 ||
        parsed > MAX_CHECKIN_MINUTES
      ) {
        setError(`学习时长需为 0–${MAX_CHECKIN_MINUTES} 之间的整数分钟`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const form = new FormData();
      form.set("note", note.trim());
      if (trimmedMinutes) form.set("minutes", trimmedMinutes);
      form.set("visibility", visibility);
      if (file) form.set("image", file);
      if (removeImage) form.set("removeImage", "true");

      const response = await fetch("/api/checkins", {
        method: "POST",
        body: form,
      });
      const payload = (await response.json().catch(() => null)) as
        | { checkin?: CheckinFormValue; error?: string }
        | null;
      if (!response.ok || !payload?.checkin) {
        throw new Error(payload?.error ?? "保存打卡失败，请稍后再试");
      }

      const next = payload.checkin;
      setSaved(next);
      setNote(next.note);
      setMinutes(next.minutes > 0 ? String(next.minutes) : "");
      setVisibility(next.visibility);
      setFile(null);
      setPreviewUrl(null);
      setRemoveImage(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setSuccess("今日打卡已保存");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存打卡失败，请稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  const removeButtonLabel =
    file || previewUrl
      ? "取消新图片"
      : removeImage
        ? "恢复原图"
        : "移除原图";

  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <h2 className="font-serif text-lg font-semibold text-ink">
            今天的打卡
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs text-ink-soft">
            {dateLabel}
          </span>
          {saved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-0.5 text-xs font-medium text-[#4f6f5e]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              今天已打卡
            </span>
          ) : null}
        </div>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
        按北京时间每天记录一次，同一天再次提交会更新今天的打卡；可以随时改为仅自己可见。
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="checkin-note"
            className="mb-1.5 block text-xs font-medium text-ink-soft"
          >
            学习心得（至少填写心得或上传图片之一）
          </label>
          <textarea
            id="checkin-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={MAX_CHECKIN_NOTE_LENGTH}
            rows={5}
            placeholder="今天学了什么、有什么收获或卡住的地方？写下来留给以后的自己。"
            className="w-full resize-y rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm leading-relaxed text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
          />
          <p className="mt-1 text-right text-[11px] text-ink-soft/80">
            {note.length}/{MAX_CHECKIN_NOTE_LENGTH}
          </p>
        </div>

        <div>
          <label
            htmlFor="checkin-minutes"
            className="mb-1.5 block text-xs font-medium text-ink-soft"
          >
            学习时长（分钟，可选）
          </label>
          <input
            id="checkin-minutes"
            type="number"
            inputMode="numeric"
            min={0}
            max={MAX_CHECKIN_MINUTES}
            step={1}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            placeholder="例如：60"
            className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent sm:max-w-44"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="checkin-image"
              className="text-xs font-medium text-ink-soft"
            >
              打卡图片（可选）
            </label>
            {displayedImage ? (
              <button
                type="button"
                onClick={handleImageAction}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-ink-soft transition hover:bg-paper-deep hover:text-danger"
              >
                {file || previewUrl ? (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                ) : removeImage ? (
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {removeButtonLabel}
              </button>
            ) : null}
          </div>

          {displayedImage ? (
            <div className="mt-2 overflow-hidden rounded-xl border border-line bg-paper/50">
              <img
                src={displayedImage}
                alt="打卡图片预览"
                className={`max-h-64 w-full object-cover ${
                  removeImage && !file ? "opacity-45" : ""
                }`}
              />
              {removeImage && !file ? (
                <p className="border-t border-line bg-gold/15 px-3 py-1.5 text-[11px] text-accent-deep">
                  保存后将移除原来的打卡图片；可以点击右上角「恢复原图」。
                </p>
              ) : null}
            </div>
          ) : (
            <label
              htmlFor="checkin-image"
              className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-paper/40 px-4 py-6 text-center transition hover:border-accent/50 hover:bg-card"
            >
              <ImagePlus className="h-5 w-5 text-accent" aria-hidden="true" />
              <span className="text-sm text-ink">选择一张学习照片</span>
              <span className="text-[11px] text-ink-soft">
                支持 JPG、PNG、WebP，单张不超过 5MB
              </span>
            </label>
          )}

          <input
            ref={fileInputRef}
            id="checkin-image"
            type="file"
            accept={CHECKIN_IMAGE_ACCEPT}
            onChange={handleFileChange}
            className="sr-only"
          />
          {saved?.hasImage && !removeImage && !previewUrl ? (
            <p className="mt-1.5 text-[11px] text-ink-soft">
              重新选择图片会替换原来的打卡图片。
            </p>
          ) : null}
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">
            谁可以看到这条打卡
          </span>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              aria-pressed={visibility === "PUBLIC"}
              onClick={() => setVisibility("PUBLIC")}
              className={`rounded-xl border px-3 py-2.5 text-left transition ${
                visibility === "PUBLIC"
                  ? "border-accent bg-accent/10"
                  : "border-line bg-paper/40 hover:border-accent/40"
              }`}
            >
              <span
                className={`flex items-center gap-1.5 text-sm font-medium ${
                  visibility === "PUBLIC" ? "text-accent-deep" : "text-ink"
                }`}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                公开打卡
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-soft">
                会展示在「同学公开打卡」里，其他同学都能看到
              </span>
            </button>
            <button
              type="button"
              aria-pressed={visibility === "PRIVATE"}
              onClick={() => setVisibility("PRIVATE")}
              className={`rounded-xl border px-3 py-2.5 text-left transition ${
                visibility === "PRIVATE"
                  ? "border-accent bg-accent/10"
                  : "border-line bg-paper/40 hover:border-accent/40"
              }`}
            >
              <span
                className={`flex items-center gap-1.5 text-sm font-medium ${
                  visibility === "PRIVATE" ? "text-accent-deep" : "text-ink"
                }`}
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                仅自己可见
              </span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-ink-soft">
                作为私人学习记录，不会出现在公开打卡流中，仅本人可见
              </span>
            </button>
          </div>
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
          >
            {error}
          </p>
        ) : null}
        {success ? (
          <p
            role="status"
            className="flex items-center gap-1.5 rounded-xl border border-sage/40 bg-sage/10 px-3 py-2 text-xs text-[#4f6f5e]"
          >
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            {success}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting ? "保存中…" : saved ? "更新今日打卡" : "完成今日打卡"}
        </button>
      </form>
    </section>
  );
}

"use client";

import { FileQuestion, Loader2, MessagesSquare, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  MAX_TOPIC_CONTENT,
  MAX_TOPIC_TITLE,
  TOPIC_TYPES,
  TOPIC_TYPE_LABELS,
  type TopicTypeValue,
} from "@/lib/community/constants";

export function TopicComposer({
  courses,
}: {
  courses: { id: string; title: string }[];
}) {
  const router = useRouter();
  const [type, setType] = useState<TopicTypeValue>("DISCUSSION");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [courseId, setCourseId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!title.trim()) {
      setError("请输入话题标题");
      return;
    }
    if (!content.trim()) {
      setError("请输入话题正文");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/community/topics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          title: title.trim(),
          content: content.trim(),
          tags: tags.trim(),
          courseId: courseId || undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { topic?: { id?: string }; error?: string }
        | null;
      if (!response.ok || !payload?.topic?.id) {
        throw new Error(payload?.error ?? "发布话题失败，请稍后再试");
      }
      setTitle("");
      setContent("");
      setTags("");
      setCourseId("");
      router.push(`/community/${payload.topic.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布话题失败，请稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="topic-composer"
      className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Plus className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="font-serif text-lg font-semibold text-ink">
          发起新话题
        </h2>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
        可以发起学习讨论，也可以选择「求资料」向同学求助；正文里用 @用户名
        提及同学会发送通知。
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
        <div>
          <span className="mb-1.5 block text-xs font-medium text-ink-soft">
            话题类型
          </span>
          <div className="grid grid-cols-2 gap-2">
            {TOPIC_TYPES.map((item) => {
              const selected = type === item;
              const Icon = item === "RESOURCE_REQUEST" ? FileQuestion : MessagesSquare;
              return (
                <button
                  key={item}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setType(item)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                    selected
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-line bg-paper/50 text-ink-soft hover:border-accent/40 hover:text-ink"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {TOPIC_TYPE_LABELS[item]}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="topic-title"
            className="mb-1.5 block text-xs font-medium text-ink-soft"
          >
            标题
          </label>
          <input
            id="topic-title"
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={MAX_TOPIC_TITLE}
            placeholder={
              type === "RESOURCE_REQUEST"
                ? "例如：求现代农业概论期末复习提纲"
                : "用一句话说清你想讨论的问题"
            }
            className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
          />
        </div>

        <div>
          <label
            htmlFor="topic-content"
            className="mb-1.5 block text-xs font-medium text-ink-soft"
          >
            正文
          </label>
          <textarea
            id="topic-content"
            name="content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={MAX_TOPIC_CONTENT}
            rows={5}
            placeholder={
              type === "RESOURCE_REQUEST"
                ? "说明你需要的资料范围、课程或章节，方便同学精准推荐。"
                : "展开描述你的想法、背景或已经尝试过的方法。"
            }
            className="w-full resize-y rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm leading-relaxed text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
          />
          <p className="mt-1 text-right text-[11px] text-ink-soft/80">
            {content.length}/{MAX_TOPIC_CONTENT}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="topic-tags"
              className="mb-1.5 block text-xs font-medium text-ink-soft"
            >
              标签（可选，逗号分隔）
            </label>
            <input
              id="topic-tags"
              name="tags"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
              placeholder="例如：期末, 记忆曲线"
              className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
            />
          </div>
          <div>
            <label
              htmlFor="topic-course"
              className="mb-1.5 block text-xs font-medium text-ink-soft"
            >
              关联课程（可选）
            </label>
            <select
              id="topic-course"
              name="course"
              value={courseId}
              onChange={(event) => setCourseId(event.target.value)}
              className="w-full rounded-xl border border-line bg-paper/40 px-3 py-2.5 text-sm text-ink outline-none transition focus:border-accent"
            >
              <option value="">不关联课程</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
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

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          {submitting ? "发布中…" : "发布话题"}
        </button>
      </form>
    </section>
  );
}

"use client";

import {
  CornerDownRight,
  FileText,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type {
  CommunityAuthor,
  RecommendedResourceCard,
  SerializedComment,
} from "@/lib/community/queries";
import { formatDateTime } from "@/lib/format";
import {
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
  type MaterialTypeValue,
  type ResourceFormatValue,
} from "@/lib/library/labels";
import { EmptyState } from "@/components/ui/empty-state";
import {
  MAX_RECOMMENDED_RESOURCES,
  ResourcePicker,
  type ResourceOption,
} from "./resource-picker";

type CurrentUserLite = {
  id: string;
  username: string;
  displayName: string;
};

function Avatar({ author }: { author: CommunityAuthor }) {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper-deep text-xs font-semibold text-accent">
      {author.displayName.slice(0, 1)}
    </span>
  );
}

function RecommendedResources({
  resources,
}: {
  resources: RecommendedResourceCard[];
}) {
  if (resources.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {resources.map((resource) => (
        <Link
          key={resource.id}
          href={`/library/${resource.id}`}
          className="group inline-flex max-w-full items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 text-xs text-ink transition hover:border-accent/50 hover:shadow-sm"
        >
          <FileText className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
          <span className="truncate font-medium underline-offset-4 group-hover:underline">
            {resource.title}
          </span>
          <span className="shrink-0 rounded bg-paper-deep px-1.5 py-0.5 text-[10px] text-ink-soft">
            {RESOURCE_FORMAT_LABELS[resource.format as ResourceFormatValue] ??
              resource.format}
          </span>
          <span className="hidden shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent-deep sm:inline">
            {MATERIAL_TYPE_LABELS[resource.materialType as MaterialTypeValue] ??
              resource.materialType}
          </span>
        </Link>
      ))}
    </div>
  );
}

function CommentBody({
  comment,
  replyToLabel,
}: {
  comment: SerializedComment;
  replyToLabel?: string | null;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Avatar author={comment.author} />
        <span className="text-sm font-medium text-ink">
          {comment.author.displayName}
        </span>
        <span className="text-xs text-ink-soft">@{comment.author.username}</span>
        {replyToLabel ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-gold/20 px-2 py-0.5 text-[11px] text-accent-deep">
            <CornerDownRight className="h-3 w-3" aria-hidden="true" />
            回复 {replyToLabel}
          </span>
        ) : null}
        <span className="ml-auto text-xs text-ink-soft/80">
          {formatDateTime(comment.createdAt)}
        </span>
      </div>
      <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink">
        {comment.content}
      </p>
      <RecommendedResources resources={comment.resources} />
    </>
  );
}

function ReplyForm({
  topicId,
  parentId,
  currentUser,
  resources,
  placeholder,
  compact = false,
  onSuccess,
  onCancel,
}: {
  topicId: string;
  parentId: string | null;
  currentUser: CurrentUserLite;
  resources: ResourceOption[];
  placeholder: string;
  compact?: boolean;
  onSuccess?: () => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [resourceIds, setResourceIds] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!content.trim()) {
      setError("请输入回复内容");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/community/topics/${topicId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          parentId: parentId ?? undefined,
          resourceIds,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "发布回复失败，请稍后再试");
      }
      setContent("");
      setResourceIds([]);
      router.refresh();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "发布回复失败，请稍后再试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={`rounded-xl border border-line bg-paper/40 p-3 ${compact ? "" : "sm:p-4"}`}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-deep text-[11px] font-semibold text-accent">
          {currentUser.displayName.slice(0, 1)}
        </span>
        <span className="text-xs text-ink-soft">
          以 <span className="font-medium text-ink">{currentUser.displayName}</span>{" "}
          的身份回复
        </span>
      </div>
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        rows={compact ? 3 : 4}
        maxLength={2000}
        placeholder={placeholder}
        aria-label={placeholder}
        className="mt-2.5 w-full resize-y rounded-xl border border-line bg-card px-3 py-2.5 text-sm leading-relaxed text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
      />
      <div className="mt-2.5">
        <ResourcePicker
          resources={resources}
          selectedIds={resourceIds}
          onChange={setResourceIds}
        />
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-ink-soft/80">
        用 @用户名 提及同学会发送通知（例如 @{currentUser.username}）；每条回复最多推荐{" "}
        {MAX_RECOMMENDED_RESOURCES} 份资料。
      </p>
      {error ? (
        <p
          role="alert"
          className="mt-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger"
        >
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={submitting || !content.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-55"
        >
          {submitting ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {submitting ? "发布中…" : "发布回复"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-line bg-card px-3.5 py-2 text-xs text-ink-soft transition hover:border-accent/40 hover:text-ink"
          >
            取消
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function TopicReplies({
  topicId,
  currentUser,
  comments,
  commentCount,
  resources,
}: {
  topicId: string;
  currentUser: CurrentUserLite;
  comments: SerializedComment[];
  commentCount: number;
  resources: ResourceOption[];
}) {
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);

  return (
    <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-paper-deep text-accent">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 className="font-serif text-lg font-semibold text-ink">
          回复 · {commentCount}
        </h2>
      </div>

      {comments.length === 0 ? (
        <EmptyState
          icon={MessageCircle}
          title="还没有回复"
          description="写下你的第一条回复，或者推荐一份对话题有帮助的资料。"
          className="mt-4 bg-paper/40"
        />
      ) : (
        <div className="mt-4 space-y-4">
          {comments.map((top) => (
            <article
              key={top.id}
              id={`comment-${top.id}`}
              className="scroll-mt-24 rounded-2xl border border-line bg-paper/35 p-4"
            >
              <CommentBody comment={top} />
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setReplyTargetId((current) =>
                      current === top.id ? null : top.id,
                    )
                  }
                  aria-expanded={replyTargetId === top.id}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent transition hover:bg-accent/10"
                >
                  <CornerDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  回复
                </button>
                {top.replies.length > 0 ? (
                  <span className="text-xs text-ink-soft/80">
                    {top.replies.length} 条二级回复
                  </span>
                ) : null}
              </div>

              {replyTargetId === top.id ? (
                <div className="mt-3">
                  <ReplyForm
                    topicId={topicId}
                    parentId={top.id}
                    currentUser={currentUser}
                    resources={resources}
                    placeholder={`回复 ${top.author.displayName}…`}
                    compact
                    onSuccess={() => setReplyTargetId(null)}
                    onCancel={() => setReplyTargetId(null)}
                  />
                </div>
              ) : null}

              {top.replies.length > 0 ? (
                <div className="mt-4 space-y-3 border-l-2 border-line pl-3 sm:pl-4">
                  {top.replies.map((reply) => {
                    const showReplyTo =
                      reply.replyToUser && reply.replyToUser.id !== top.author.id
                        ? reply.replyToUser.displayName
                        : null;
                    return (
                      <div
                        key={reply.id}
                        id={`comment-${reply.id}`}
                        className="scroll-mt-24 rounded-xl border border-line/70 bg-card/70 p-3.5"
                      >
                        <CommentBody comment={reply} replyToLabel={showReplyTo} />
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              setReplyTargetId((current) =>
                                current === reply.id ? null : reply.id,
                              )
                            }
                            aria-expanded={replyTargetId === reply.id}
                            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-accent transition hover:bg-accent/10"
                          >
                            <CornerDownRight
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            回复
                          </button>
                        </div>
                        {replyTargetId === reply.id ? (
                          <div className="mt-2.5">
                            <ReplyForm
                              topicId={topicId}
                              parentId={reply.id}
                              currentUser={currentUser}
                              resources={resources}
                              placeholder={`回复 ${reply.author.displayName}…`}
                              compact
                              onSuccess={() => setReplyTargetId(null)}
                              onCancel={() => setReplyTargetId(null)}
                            />
                          </div>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}

      <div className="mt-6 border-t border-line pt-5">
        <h3 className="font-serif text-base font-semibold text-ink">
          写下回复
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-ink-soft">
          回复时可以附带最多 {MAX_RECOMMENDED_RESOURCES} 份推荐资料，并在正文里 @用户名
          通知同学。
        </p>
        <div className="mt-3">
          <ReplyForm
            topicId={topicId}
            parentId={null}
            currentUser={currentUser}
            resources={resources}
            placeholder="分享你的想法、经验或资料推荐…"
          />
        </div>
      </div>
    </section>
  );
}

import {
  ArrowLeft,
  CheckCircle2,
  FileQuestion,
  MessagesSquare,
  Tag,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ResolveToggle } from "@/components/community/resolve-toggle";
import { TopicReplies } from "@/components/community/topic-replies";
import { getCurrentUser } from "@/lib/auth";
import { getTopicDetail } from "@/lib/community/queries";
import { TOPIC_TYPE_LABELS } from "@/lib/community/validation";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "话题详情 · 书房社区",
};

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { topicId } = await params;
  const detail = await getTopicDetail(topicId);
  if (!detail) notFound();

  const resources = await prisma.resource.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      title: true,
      format: true,
      materialType: true,
      category: true,
    },
  });

  const isAuthor = detail.author.id === user.id;
  const isRequest = detail.type === "RESOURCE_REQUEST";
  const TypeIcon = isRequest ? FileQuestion : MessagesSquare;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-5 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/community"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回互助社区
      </Link>

      <article className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              isRequest
                ? "bg-gold/25 text-[#7a5c22]"
                : "bg-sage/15 text-[#4f6f5e]"
            }`}
          >
            <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            {TOPIC_TYPE_LABELS[detail.type]}
          </span>
          {detail.resolved ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-0.5 text-xs font-medium text-[#4f6f5e]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              已解决
            </span>
          ) : null}
          {detail.course ? (
            <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs text-ink-soft">
              {detail.course.title}
            </span>
          ) : null}
        </div>

        <h1 className="mt-3.5 font-serif text-2xl font-semibold leading-snug text-ink sm:text-[28px]">
          {detail.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-soft">
          <span className="flex items-center gap-1.5 text-sm text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-paper-deep text-[11px] font-semibold text-accent">
              {detail.author.displayName.slice(0, 1)}
            </span>
            <span className="font-medium">{detail.author.displayName}</span>
          </span>
          <span>@{detail.author.username}</span>
          <span aria-hidden="true">·</span>
          <span>{formatDateTime(detail.createdAt)}</span>
        </div>

        {detail.tags.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Tag className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
            {detail.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-paper-deep/80 px-2.5 py-0.5 text-[11px] text-ink-soft"
              >
                #{tag}
              </span>
            ))}
          </div>
        ) : null}

        <div className="mt-5 whitespace-pre-wrap break-words border-t border-line/70 pt-5 text-sm leading-relaxed text-ink sm:text-[15px]">
          {detail.content}
        </div>

        {isAuthor ? (
          <div className="mt-6 flex flex-col gap-2 border-t border-line/70 pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-ink-soft">
              只有话题作者可以标记或取消「已解决」。标记后同学能一眼看到问题已经有了答案。
            </p>
            <ResolveToggle topicId={detail.id} resolved={detail.resolved} />
          </div>
        ) : null}
      </article>

      <TopicReplies
        topicId={detail.id}
        currentUser={{
          id: user.id,
          username: user.username,
          displayName: user.displayName,
        }}
        comments={detail.comments}
        commentCount={detail.commentCount}
        resources={resources}
      />
    </div>
  );
}

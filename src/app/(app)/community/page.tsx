import {
  CheckCircle2,
  FileQuestion,
  MessageCircle,
  MessagesSquare,
  Search,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { TopicComposer } from "@/components/community/topic-composer";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import { listTopics, type SerializedTopicSummary } from "@/lib/community/queries";
import {
  COMMUNITY_PAGE_SIZE,
  isTopicType,
  TOPIC_TYPE_LABELS,
  type TopicTypeValue,
} from "@/lib/community/validation";
import { formatDateTime } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "互助社区 · 书房社区",
};

const TABS: { label: string; value?: TopicTypeValue }[] = [
  { label: "全部话题", value: undefined },
  { label: "学习话题", value: "DISCUSSION" },
  { label: "求资料", value: "RESOURCE_REQUEST" },
];

function buildPageHref(
  type: TopicTypeValue | undefined,
  q: string,
  page: number,
): string {
  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/community?${query}` : "/community";
}

function TopicCard({ topic }: { topic: SerializedTopicSummary }) {
  const isRequest = topic.type === "RESOURCE_REQUEST";
  const TypeIcon = isRequest ? FileQuestion : MessagesSquare;
  return (
    <Link
      href={`/community/${topic.id}`}
      className="group block rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
            isRequest
              ? "bg-gold/25 text-[#7a5c22]"
              : "bg-sage/15 text-[#4f6f5e]"
          }`}
        >
          <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {TOPIC_TYPE_LABELS[topic.type]}
        </span>
        {topic.resolved ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-2.5 py-0.5 text-xs font-medium text-[#4f6f5e]">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            已解决
          </span>
        ) : null}
        {topic.course ? (
          <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs text-ink-soft">
            {topic.course.title}
          </span>
        ) : null}
        <span className="ml-auto text-xs text-ink-soft/80">
          {formatDateTime(topic.createdAt)}
        </span>
      </div>

      <h2 className="mt-3 font-serif text-lg font-semibold leading-snug text-ink transition group-hover:text-accent">
        {topic.title}
      </h2>
      <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-ink-soft">
        {topic.excerpt}
      </p>

      {topic.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {topic.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-paper-deep/80 px-2 py-0.5 text-[11px] text-ink-soft"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3 text-xs text-ink-soft">
        <span className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-paper-deep text-[10px] font-semibold text-accent">
            {topic.author.displayName.slice(0, 1)}
          </span>
          <span className="font-medium text-ink">{topic.author.displayName}</span>
          <span>@{topic.author.username}</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          {topic.commentCount} 条回复
        </span>
      </div>
    </Link>
  );
}

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const rawType = typeof params.type === "string" ? params.type.toUpperCase() : "";
  const type = isTopicType(rawType) ? rawType : undefined;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 60) : "";
  const rawPage = Number.parseInt(
    typeof params.page === "string" ? params.page : "1",
    10,
  );
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const [result, courses] = await Promise.all([
    listTopics({
      type,
      q: q || undefined,
      page,
      pageSize: COMMUNITY_PAGE_SIZE,
    }),
    prisma.course.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "asc" },
      select: { id: true, title: true },
    }),
  ]);

  const hasFilter = Boolean(q || type);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            互助社区
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            跨专业的同学在这里交流学习方法、求资料与互相答疑；回复可以直接推荐资料，记得用
            @用户名 通知同学。
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-soft">
          共 {result.total} 个话题
        </span>
      </header>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-line bg-card/70 p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="话题分类">
          {TABS.map((tab) => {
            const active = tab.value === type;
            return (
              <Link
                key={tab.label}
                href={buildPageHref(tab.value, q, 1)}
                aria-current={active ? "page" : undefined}
                className={`rounded-xl px-3 py-1.5 text-sm transition ${
                  active
                    ? "bg-accent text-white shadow-sm"
                    : "text-ink-soft hover:bg-paper-deep/70 hover:text-ink"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </nav>

        <form
          method="get"
          action="/community"
          className="flex min-w-0 items-center gap-2 sm:w-auto"
        >
          {type ? <input type="hidden" name="type" value={type} /> : null}
          <div className="relative min-w-0 flex-1 sm:w-60 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="搜索标题、正文或标签"
              aria-label="搜索话题"
              className="w-full rounded-xl border border-line bg-paper/50 py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
            />
          </div>
          <button
            type="submit"
            className="shrink-0 rounded-xl border border-line bg-card px-3 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
          >
            搜索
          </button>
          {q ? (
            <Link
              href={buildPageHref(type, "", 1)}
              className="shrink-0 rounded-xl px-2.5 py-2 text-xs text-ink-soft transition hover:text-accent"
            >
              清空
            </Link>
          ) : null}
        </form>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="min-w-0 space-y-4">
          {result.items.length === 0 ? (
            <EmptyState
              icon={MessagesSquare}
              title={hasFilter ? "没有找到相关话题" : "还没有话题"}
              description={
                hasFilter
                  ? "换个关键词或切换话题分类试试看。"
                  : "发起一个学习话题，或者选择「求资料」向同学求助吧。"
              }
              action={
                hasFilter ? (
                  <Link
                    href="/community"
                    className="inline-flex items-center rounded-xl border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
                  >
                    查看全部话题
                  </Link>
                ) : (
                  <a
                    href="#topic-composer"
                    className="inline-flex items-center rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep"
                  >
                    发起第一个话题
                  </a>
                )
              }
            />
          ) : (
            result.items.map((topic) => <TopicCard key={topic.id} topic={topic} />)
          )}

          {result.totalPages > 1 ? (
            <nav
              className="flex items-center justify-between gap-3 pt-1"
              aria-label="话题分页"
            >
              {result.page > 1 ? (
                <Link
                  href={buildPageHref(type, q, result.page - 1)}
                  className="rounded-xl border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  上一页
                </Link>
              ) : (
                <span className="rounded-xl border border-line/60 px-4 py-2 text-sm text-ink-soft/50">
                  上一页
                </span>
              )}
              <span className="text-xs text-ink-soft">
                第 {result.page} / {result.totalPages} 页
              </span>
              {result.page < result.totalPages ? (
                <Link
                  href={buildPageHref(type, q, result.page + 1)}
                  className="rounded-xl border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  下一页
                </Link>
              ) : (
                <span className="rounded-xl border border-line/60 px-4 py-2 text-sm text-ink-soft/50">
                  下一页
                </span>
              )}
            </nav>
          ) : null}
        </div>

        <div className="order-first lg:order-none lg:sticky lg:top-24">
          <TopicComposer courses={courses} />
        </div>
      </div>
    </div>
  );
}

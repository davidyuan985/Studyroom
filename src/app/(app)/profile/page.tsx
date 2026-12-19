import {
  BookOpen,
  CalendarCheck,
  Clock,
  Flame,
  LogOut,
  MessagesSquare,
  NotebookPen,
  Quote,
  School,
  Sparkles,
  Star,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { CheckinRecordCard } from "@/components/checkin/checkin-record-card";
import { FortuneBadge } from "@/components/checkin/fortune-badge";
import { DemoResetButton } from "@/components/profile/demo-reset-button";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import {
  formatCheckinDateLabel,
  formatStudyMinutes,
  getBeijingDateString,
} from "@/lib/checkin/date";
import { getCheckinSummary, listMyCheckins } from "@/lib/checkin/queries";
import { getDailyFortune } from "@/lib/checkin/fortune";
import { getDailyQuote } from "@/lib/checkin/quotes";
import {
  RESOURCE_CATEGORY_LABELS,
  excerpt,
  formatDate,
  formatDateTime,
} from "@/lib/format";
import {
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
  type MaterialTypeValue,
  type ResourceFormatValue,
} from "@/lib/library/labels";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "个人中心 · 书房社区",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [favorites, progressRows, recentCheckins, checkinSummary] =
    await Promise.all([
      prisma.favorite.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: {
          resource: {
            select: {
              id: true,
              title: true,
              description: true,
              category: true,
              format: true,
              materialType: true,
            },
          },
        },
      }),
      prisma.readingProgress.findMany({
        where: { userId: user.id },
        orderBy: { lastReadAt: "desc" },
        take: 6,
        include: {
          resource: {
            select: {
              id: true,
              title: true,
              format: true,
              pageCount: true,
            },
          },
        },
      }),
      listMyCheckins(user.id, { limit: 6 }),
      getCheckinSummary(user.id),
    ]);

  const today = getBeijingDateString();
  const quote = getDailyQuote(today);
  const fortune = getDailyFortune(user.id, today);
  const todayLabel = formatCheckinDateLabel(today);
  const isDemo = user.role === "DEMO";

  const learningEntries = [
    {
      href: "/library?favorite=1",
      label: "我的收藏",
      description: "查看收藏过的资料",
      icon: Star,
    },
    {
      href: "/checkin",
      label: "每日打卡",
      description: "记录心得、图片与学习时长",
      icon: CalendarCheck,
    },
    {
      href: "/library/courses?followed=1",
      label: "我关注的课程",
      description: "查看已关注的课程",
      icon: School,
    },
    {
      href: "/notebook",
      label: "Notebook Studio",
      description: "生成抽认卡、测验与思维导图",
      icon: NotebookPen,
    },
    {
      href: "/community",
      label: "互助社区",
      description: "发起话题、求资料与回复同学",
      icon: MessagesSquare,
    },
    {
      href: "/library/upload",
      label: "上传资料",
      description: "分享文档或图片组",
      icon: UploadCloud,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          个人中心
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          管理你的账号信息，查看收藏、阅读进度与每日打卡记录。
        </p>
      </div>

      <section className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-paper-deep font-serif text-xl font-semibold text-accent">
              {user.displayName.slice(0, 1)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-serif text-xl font-semibold text-ink">
                  {user.displayName}
                </h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isDemo
                      ? "bg-gold/25 text-accent-deep"
                      : "bg-sage/15 text-[#4f6f5e]"
                  }`}
                >
                  {isDemo ? "演示账号" : "普通用户"}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-ink-soft">@{user.username}</p>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl border border-line px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              退出登录
            </button>
          </form>
        </div>

        {user.bio ? (
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">{user.bio}</p>
        ) : null}

        <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm sm:grid-cols-3">
          <div>
            <dt className="text-xs text-ink-soft">注册时间</dt>
            <dd className="mt-0.5 text-ink">{formatDate(user.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">账号角色</dt>
            <dd className="mt-0.5 text-ink">
              {isDemo ? "演示体验" : "个人学习"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-ink-soft">用户名</dt>
            <dd className="mt-0.5 text-ink">{user.username}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-7">
        <h2 className="font-serif text-lg font-semibold text-ink">
          我的学习入口
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {learningEntries.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start gap-3 rounded-xl border border-line bg-paper/50 p-4 transition hover:border-accent/40 hover:bg-card hover:shadow-sm"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-accent transition group-hover:bg-accent group-hover:text-white">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">
                    {item.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-soft">
                    {item.description}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/15 via-card to-sage/10 p-6 shadow-sm sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-deep">
              <Quote className="h-3.5 w-3.5" aria-hidden="true" />
              今日学习赠语 · {todayLabel}
            </span>
            <blockquote className="mt-2 font-serif text-xl leading-relaxed text-ink">
              “{quote.text}”
            </blockquote>
            <p className="mt-1.5 text-sm text-ink-soft">—— {quote.author}</p>
          </div>
          <Link
            href="/checkin"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
          >
            <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            去今日打卡
          </Link>
        </div>

        <div className="mt-5 grid gap-3 border-t border-gold/30 pt-4 sm:grid-cols-3">
          <div className="rounded-xl border border-line/80 bg-card/75 p-3.5">
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <CalendarCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              累计打卡
            </span>
            <p className="mt-1 font-serif text-xl font-semibold text-ink">
              {checkinSummary.totalCount} 天
            </p>
          </div>
          <div className="rounded-xl border border-line/80 bg-card/75 p-3.5">
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <Flame className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              连续打卡
            </span>
            <p className="mt-1 font-serif text-xl font-semibold text-ink">
              {checkinSummary.currentStreak} 天
            </p>
          </div>
          <div className="rounded-xl border border-line/80 bg-card/75 p-3.5">
            <span className="flex items-center gap-1.5 text-xs text-ink-soft">
              <Clock className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              累计学习时长
            </span>
            <p className="mt-1 font-serif text-xl font-semibold text-ink">
              {formatStudyMinutes(checkinSummary.totalMinutes)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 md:grid-cols-2 md:items-start">
        <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
              <Star className="h-4 w-4 text-accent" aria-hidden="true" />
              我的收藏
            </h2>
            <Link
              href="/library?favorite=1"
              className="text-xs font-medium text-accent underline-offset-4 hover:underline"
            >
              查看全部
            </Link>
          </div>

          {favorites.length === 0 ? (
            <EmptyState
              icon={Star}
              title="还没有收藏资料"
              description="在资料库遇到值得反复看的资料，点一下收藏就会出现在这里。"
              className="mt-4 bg-paper/40"
              action={
                <Link
                  href="/library"
                  className="inline-flex items-center rounded-xl border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  去资料库逛逛
                </Link>
              }
            />
          ) : (
            <ul className="mt-4 space-y-2.5">
              {favorites.map(({ resource }) => (
                <li key={resource.id}>
                  <Link
                    href={`/library/${resource.id}`}
                    className="group flex items-start gap-3 rounded-xl border border-line bg-paper/40 p-3 transition hover:border-accent/40 hover:bg-card"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-accent">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink transition group-hover:text-accent">
                        {resource.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-ink-soft">
                        {RESOURCE_CATEGORY_LABELS[resource.category] ??
                          resource.category}{" "}
                        ·{" "}
                        {RESOURCE_FORMAT_LABELS[resource.format as ResourceFormatValue] ??
                          resource.format}{" "}
                        ·{" "}
                        {MATERIAL_TYPE_LABELS[resource.materialType as MaterialTypeValue] ??
                          resource.materialType}
                      </span>
                      {resource.description ? (
                        <span className="mt-1 block text-xs text-ink-soft/80">
                          {excerpt(resource.description, 56)}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
              <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
              阅读进度
            </h2>
            <Link
              href="/library"
              className="text-xs font-medium text-accent underline-offset-4 hover:underline"
            >
              去资料库
            </Link>
          </div>

          {progressRows.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="还没有阅读进度"
              description="打开任何一份资料开始阅读，阅读进度会自动记录在这里。"
              className="mt-4 bg-paper/40"
              action={
                <Link
                  href="/library"
                  className="inline-flex items-center rounded-xl border border-line bg-card px-4 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  去读一份资料
                </Link>
              }
            />
          ) : (
            <ul className="mt-4 space-y-2.5">
              {progressRows.map((row) => {
                const percent = Math.min(
                  100,
                  Math.max(0, row.progressPercent),
                );
                return (
                  <li key={row.id}>
                    <Link
                      href={`/library/${row.resource.id}`}
                      className="group block rounded-xl border border-line bg-paper/40 p-3.5 transition hover:border-accent/40 hover:bg-card"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-ink transition group-hover:text-accent">
                          {row.resource.title}
                        </span>
                        <span className="shrink-0 text-xs font-medium text-accent">
                          {percent}%
                        </span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-paper-deep">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-xs text-ink-soft">
                        <span>
                          {row.currentPage
                            ? `读到第 ${row.currentPage} 页`
                            : "已开始阅读"}
                          {row.resource.pageCount
                            ? ` / 共 ${row.resource.pageCount} 页`
                            : ""}
                        </span>
                        <span>{formatDateTime(row.lastReadAt)}</span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-ink">
              <CalendarCheck className="h-4 w-4 text-accent" aria-hidden="true" />
              我的打卡记录
            </h2>
            <FortuneBadge fortune={fortune} />
          </div>
          <Link
            href="/checkin"
            className="text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            去打卡页
          </Link>
        </div>

        {recentCheckins.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="还没有打卡记录"
            description="每天留下一点学习痕迹，完成后会汇总在这里。"
            className="mt-4 bg-paper/40"
            action={
              <Link
                href="/checkin"
                className="inline-flex items-center rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep"
              >
                完成第一次打卡
              </Link>
            }
          />
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {recentCheckins.map((checkin) => (
              <CheckinRecordCard
                key={checkin.id}
                checkin={checkin}
                showAuthor={false}
                compact
              />
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-accent-deep">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          即将上线
        </span>
        <h2 className="mt-3 font-serif text-lg font-semibold text-ink">
          更多个性化设置
        </h2>
        <ul className="mt-3 space-y-2.5">
          {[
            "修改昵称、头像与个人简介",
            "配置复习偏好与 AI 模式",
            "导出个人学习数据与打卡回顾",
          ].map((feature) => (
            <li
              key={feature}
              className="flex items-start gap-2.5 text-sm leading-relaxed text-ink-soft"
            >
              <span
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                aria-hidden="true"
              />
              {feature}
            </li>
          ))}
        </ul>
      </section>

      {isDemo ? (
        <section className="rounded-2xl border border-line bg-card p-6 shadow-sm sm:p-7">
          <h2 className="font-serif text-lg font-semibold text-ink">
            演示数据重置
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            演示账号是公共体验账号，数据可能被其他访客修改。重置会清空该账号当前的课程、上传的资料及文件、收藏、关注、阅读进度、学习产物、话题、回复、通知、打卡记录与打卡图片，并恢复为初始的空白书房；普通用户的数据不受影响。
          </p>
          <DemoResetButton />
          <p className="mt-3 text-xs text-ink-soft">
            也可以在项目目录运行{" "}
            <code className="rounded bg-paper-deep px-1.5 py-0.5 font-mono text-[11px] text-ink">
              npm run demo:reset
            </code>{" "}
            完成同样的重置。
          </p>
        </section>
      ) : null}
    </div>
  );
}

import {
  CalendarCheck,
  CalendarDays,
  Clock,
  Flame,
  Quote,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckinForm } from "@/components/checkin/checkin-form";
import { CheckinRecordCard } from "@/components/checkin/checkin-record-card";
import { FortuneCard } from "@/components/checkin/fortune-card";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentUser } from "@/lib/auth";
import {
  formatCheckinDateLabel,
  formatStudyMinutes,
  getBeijingDateString,
} from "@/lib/checkin/date";
import {
  getCheckinSummary,
  getTodayCheckin,
  listMyCheckins,
  listPublicCheckins,
} from "@/lib/checkin/queries";
import { getDailyFortune } from "@/lib/checkin/fortune";
import { getDailyQuote } from "@/lib/checkin/quotes";

export const metadata = {
  title: "每日打卡 · 书房社区",
};

export default async function CheckinPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const today = getBeijingDateString();
  const quote = getDailyQuote(today);
  const fortune = getDailyFortune(user.id, today);
  const dateLabel = formatCheckinDateLabel(today);

  const [todayCheckin, myCheckins, publicCheckins, summary] = await Promise.all([
    getTodayCheckin(user.id),
    listMyCheckins(user.id, { limit: 12 }),
    listPublicCheckins({ limit: 20 }),
    getCheckinSummary(user.id),
  ]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            每日打卡
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            按北京时间每天留下一点学习痕迹：写下心得、上传一张照片，也可以设为仅自己可见的私人记录。
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1 text-xs text-ink-soft">
          <CalendarDays className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          {dateLabel}
        </span>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-stretch">
        <section className="relative flex items-center overflow-hidden rounded-3xl border border-gold/40 bg-gradient-to-br from-gold/20 via-card to-sage/10 p-5 shadow-sm sm:p-7">
          <div className="flex w-full items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/25 text-accent-deep">
              <Quote className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-medium tracking-wide text-accent-deep">
                今日学习赠语
              </p>
              <blockquote className="mt-2 font-serif text-xl leading-relaxed text-ink sm:text-2xl">
                “{quote.text}”
              </blockquote>
              <p className="mt-2 text-sm text-ink-soft">—— {quote.author}</p>
            </div>
          </div>
        </section>

        <FortuneCard fortune={fortune} />
      </div>

      <section
        aria-label="打卡统计"
        className="grid gap-3 sm:grid-cols-3"
      >
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl font-semibold text-ink">
              {summary.totalCount} 天
            </p>
            <p className="text-xs text-ink-soft">累计打卡</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/25 text-accent-deep">
            <Flame className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl font-semibold text-ink">
              {summary.currentStreak} 天
            </p>
            <p className="text-xs text-ink-soft">连续打卡</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-4 shadow-sm">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sage/15 text-[#4f6f5e]">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <p className="font-serif text-xl font-semibold text-ink">
              {formatStudyMinutes(summary.totalMinutes)}
            </p>
            <p className="text-xs text-ink-soft">累计学习时长</p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        <CheckinForm
          initialCheckin={
            todayCheckin
              ? {
                  id: todayCheckin.id,
                  note: todayCheckin.note,
                  minutes: todayCheckin.minutes,
                  visibility: todayCheckin.visibility,
                  hasImage: todayCheckin.hasImage,
                  imageUrl: todayCheckin.imageUrl,
                  updatedAt: todayCheckin.updatedAt,
                }
              : null
          }
          dateLabel={dateLabel}
        />

        <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage/15 text-[#4f6f5e]">
                <UsersRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="font-serif text-lg font-semibold text-ink">
                同学公开打卡
              </h2>
            </div>
            <span className="rounded-full bg-paper-deep px-2.5 py-0.5 text-xs text-ink-soft">
              {publicCheckins.length} 条
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
            这里只展示选择「公开打卡」的记录；设为仅自己可见的私人记录不会出现在这里。
          </p>

          {publicCheckins.length === 0 ? (
            <EmptyState
              icon={UsersRound}
              title="还没有同学公开打卡"
              description="完成今天的打卡并选择公开，就能和同学一起留下学习节奏。"
              className="mt-4 bg-paper/40"
            />
          ) : (
            <div className="mt-4 space-y-3">
              {publicCheckins.map((checkin) => (
                <CheckinRecordCard key={checkin.id} checkin={checkin} />
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent/10 text-accent">
              <CalendarCheck className="h-4 w-4" aria-hidden="true" />
            </span>
            <h2 className="font-serif text-lg font-semibold text-ink">
              我的打卡记录
            </h2>
          </div>
          <Link
            href="/profile"
            className="text-xs font-medium text-accent underline-offset-4 hover:underline"
          >
            在个人中心查看汇总
          </Link>
        </div>

        {myCheckins.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="还没有打卡记录"
            description="从今天开始记录学习心得或一张学习照片，慢慢积累成自己的学习轨迹。"
            className="mt-4 bg-paper/40"
          />
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {myCheckins.map((checkin) => (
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
    </div>
  );
}

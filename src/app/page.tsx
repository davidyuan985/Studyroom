import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  NotebookPen,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { AnnouncementBanner } from "@/components/home/announcement-banner";
import { CourseCard } from "@/components/home/course-card";
import { ResourceCard } from "@/components/home/resource-card";
import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { listActiveAnnouncements } from "@/lib/community/queries";
import { NAV_ITEMS } from "@/lib/nav";
import { prisma } from "@/lib/prisma";

async function getHomeData(userId: string) {
  return Promise.all([
    prisma.course.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: { _count: { select: { resources: true } } },
    }),
    prisma.resource.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      include: {
        course: { select: { id: true, title: true } },
        subject: { select: { id: true, name: true } },
        favorites: { where: { userId }, select: { id: true } },
        _count: { select: { favorites: true } },
      },
    }),
  ]);
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const [data, announcements] = await Promise.all([
    user ? getHomeData(user.id) : Promise.resolve(null),
    listActiveAnnouncements(2),
  ]);
  const courses = data?.[0] ?? [];
  const resources = data?.[1] ?? [];

  return (
    <AppShell user={user}>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-16 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-card/80 px-3 py-1 text-xs font-medium text-accent shadow-sm">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            跨专业学习资料与 AI 复习社区
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            把不同专业的课，
            <br className="hidden sm:block" />
            读成自己的书房
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-ink-soft sm:text-base">
            把课程资料、书籍文章和零散笔记收进同一个温暖的书房：预提取正文方便随时回看，学习台帮你把资料变成抽认卡与测验，社区里还有一起跨专业前行的同学。
          </p>

          {user ? (
            <div className="mt-8 flex flex-col items-center gap-3">
              <p className="text-sm text-ink-soft">
                你好，<span className="font-medium text-ink">{user.displayName}</span>
                ，欢迎回到书房。
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/notebook"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
                >
                  <NotebookPen className="h-4 w-4" aria-hidden="true" />
                  进入 Notebook 学习台
                </Link>
                <Link
                  href="/library"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-card px-5 py-3 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  浏览资料库
                </Link>
              </div>
            </div>
          ) : (
            <div className="mx-auto mt-8 max-w-sm">
              <DemoLoginButton />
              <div className="mt-3 flex items-center justify-center gap-3 text-sm text-ink-soft">
                <Link
                  href="/login"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  登录
                </Link>
                <span className="text-line" aria-hidden="true">
                  |
                </span>
                <Link
                  href="/register"
                  className="font-medium text-accent underline-offset-4 hover:underline"
                >
                  注册一间自己的书房
                </Link>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                演示账号自带 7 门真实课程与 107 份学习资料（含数学分析、高等代数、大学英语与已提取正文），无需配置即可体验。
              </p>
            </div>
          )}
        </div>
      </section>

      <AnnouncementBanner items={announcements} />

      {/* 五个模块入口 */}
      <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="mb-5">
          <h2 className="font-serif text-2xl font-semibold text-ink">
            书房里的五个角落
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            从收集资料到复习输出，一步步把知识留在自己手里。
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-md"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-paper-deep text-accent transition group-hover:bg-accent group-hover:text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-3.5 font-serif text-lg font-semibold text-ink">
                  {item.label}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {item.description}
                </p>
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-accent">
                  进入
                  <ArrowRight
                    className="h-3.5 w-3.5 transition group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 登录后的我的书房 / 未登录的演示说明 */}
      {user ? (
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="rounded-3xl border border-line bg-card/60 p-5 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">
                  我的书房
                </h2>
                <p className="mt-1 text-sm text-ink-soft">
                  {courses.length > 0 || resources.length > 0
                    ? "这是你目前收进来的课程与资料。"
                    : "书房还空着，先放几份资料进来吧。"}
                </p>
              </div>
              {user.role === "DEMO" ? (
                <span className="rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-accent-deep">
                  演示书房 · 公共体验账号
                </span>
              ) : null}
            </div>

            {courses.length === 0 && resources.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-line bg-paper/70 p-6 text-center">
                <p className="text-sm text-ink-soft">
                  你的书房还没有课程和资料。
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
                  <Link
                    href="/library"
                    className="font-medium text-accent underline-offset-4 hover:underline"
                  >
                    去资料库看看
                  </Link>
                  <span className="text-line" aria-hidden="true">
                    |
                  </span>
                  <Link
                    href="/notebook"
                    className="font-medium text-accent underline-offset-4 hover:underline"
                  >
                    了解 Notebook 学习台
                  </Link>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-8">
                {courses.length > 0 ? (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                      <span
                        className="h-4 w-1 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                      课程 · {courses.length}
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {courses.map((course) => (
                        <CourseCard
                          key={course.id}
                          course={course}
                          resourceCount={course._count.resources}
                        />
                      ))}
                    </div>
                  </div>
                ) : null}

                {resources.length > 0 ? (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-ink">
                      <span
                        className="h-4 w-1 rounded-full bg-sage"
                        aria-hidden="true"
                      />
                      学习资料 · {resources.length}
                    </h3>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {resources.map((resource) => (
                        <ResourceCard key={resource.id} resource={resource} />
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <div className="rounded-3xl border border-line bg-card/60 p-5 sm:p-8">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              演示账号里有什么
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              点击上方「一键体验演示账号」，立刻进入一间准备好的示范书房。
            </p>
            <div className="mt-5 grid gap-4 md:grid-cols-3">
              {[
                {
                  title: "7 门真实课程",
                  desc: "来自 Bookroom 与本地学习资料：现代农业概论、大学物理实验、数学分析、高等代数、高等数学、概率论与数理统计、大学英语。",
                },
                {
                  title: "107 份学习资料",
                  desc: "涵盖数学分析按章教材与讲义、高等代数习题解答、英语四六级词汇与真题、农概课件真题、物理实验资料与长篇小说，支持在线阅读与下载。",
                },
                {
                  title: "AI 问答与学习台",
                  desc: "已提取正文的资料可直接用于 AI 问答与 Notebook Studio；扫描版 PDF 与转换版 EPUB 也能流畅阅读。",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-line bg-paper/60 p-4"
                >
                  <CheckCircle2
                    className="h-5 w-5 text-sage"
                    aria-hidden="true"
                  />
                  <h3 className="mt-2.5 font-serif text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </AppShell>
  );
}

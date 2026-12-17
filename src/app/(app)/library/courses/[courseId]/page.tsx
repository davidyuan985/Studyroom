import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Layers,
  Plus,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CourseResourceItem } from "@/components/library/course-resource-item";
import { FollowButton } from "@/components/library/follow-button";
import { getCurrentUser } from "@/lib/auth";
import { getCourseHome } from "@/lib/library/queries";

export const metadata = {
  title: "课程主页 · 书房社区",
};

export default async function CourseHomePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { courseId } = await params;
  const data = await getCourseHome(courseId, user.id);
  if (!data) notFound();

  const { course, packageGroups, missingTypes } = data;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/library/courses"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回课程中心
      </Link>

      <header
        className="rounded-2xl border border-line border-t-4 bg-card p-5 shadow-sm sm:p-6"
        style={{ borderTopColor: course.color }}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <span
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl"
              style={{ backgroundColor: `${course.color}22` }}
              aria-hidden="true"
            >
              {course.icon || "📘"}
            </span>
            <div className="min-w-0">
              <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                {course.title}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-soft">
                {course.subject ? <span>科目：{course.subject.name}</span> : null}
                {course.code ? <span>课程代码：{course.code}</span> : null}
                {course.semester ? <span>{course.semester}</span> : null}
                <span className="inline-flex items-center gap-1">
                  <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                  创建者：{course.uploader.displayName}
                </span>
              </div>
              {course.description ? (
                <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">
                  {course.description}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-ink-soft">
              <Layers className="h-4 w-4" aria-hidden="true" />
              资料总数{" "}
              <span className="font-medium text-ink">{course.resourceCount}</span>
            </span>
            <FollowButton
              endpoint={`/api/courses/${course.id}/follow`}
              initialFollowing={course.isFollowed}
              initialCount={course.followerCount}
            />
            <Link
              href={`/library/upload?courseId=${course.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              上传资料到本课程
            </Link>
          </div>
        </div>
      </header>

      <section className="space-y-3">
        <div>
          <h2 className="font-serif text-xl font-semibold text-ink">
            复习资料包
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            按课件、笔记、习题、真题、答案与拓展六类自动聚合本课程资料。
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {packageGroups.map((group) => (
            <div
              key={group.type}
              className="rounded-2xl border border-line bg-card p-4 shadow-sm"
              data-testid={`package-group-${group.type}`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-base font-semibold text-ink">
                  {group.label}
                </h3>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    group.resources.length > 0
                      ? "bg-accent/10 text-accent-deep"
                      : "bg-paper-deep text-ink-soft"
                  }`}
                >
                  {group.resources.length > 0
                    ? `${group.resources.length} 份`
                    : "暂无"}
                </span>
              </div>

              {group.resources.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {group.resources.map((resource) => (
                    <CourseResourceItem
                      key={resource.id}
                      resource={resource}
                    />
                  ))}
                </ul>
              ) : (
                <p className="mt-3 rounded-xl border border-dashed border-line bg-paper/40 px-3 py-4 text-center text-xs text-ink-soft">
                  暂无该类资料
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <section
        className={`rounded-2xl border p-5 shadow-sm sm:p-6 ${
          missingTypes.length > 0
            ? "border-gold/60 bg-gold/10"
            : "border-sage/40 bg-sage/10"
        }`}
        data-testid="missing-list"
      >
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-ink">
          {missingTypes.length > 0 ? (
            <AlertTriangle className="h-5 w-5 text-[#7a5c22]" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-5 w-5 text-[#4f6f5e]" aria-hidden="true" />
          )}
          缺失资料清单
        </h2>

        {missingTypes.length > 0 ? (
          <>
            <p className="mt-1.5 text-sm text-ink-soft">
              以下类型的资料尚未收录，欢迎补充到本课程：
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {missingTypes.map((item) => (
                <li
                  key={item.type}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gold/40 bg-card/80 px-3 py-2.5"
                  data-testid={`missing-${item.type}`}
                >
                  <div>
                    <p className="text-sm font-medium text-ink">{item.label}</p>
                    <p className="text-xs text-ink-soft">尚未收录该类资料</p>
                  </div>
                  <Link
                    href={`/library/upload?courseId=${course.id}&materialType=${item.type}`}
                    className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent-deep transition hover:bg-accent hover:text-white"
                  >
                    上传此类资料
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="mt-1.5 text-sm text-[#3f5e4d]">
            六类资料已齐全，这份课程资料包已经很完整了。
          </p>
        )}
      </section>
    </div>
  );
}

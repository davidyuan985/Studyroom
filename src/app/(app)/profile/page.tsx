import {
  LogOut,
  NotebookPen,
  School,
  Sparkles,
  Star,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/actions/auth";
import { DemoResetButton } from "@/components/profile/demo-reset-button";
import { getCurrentUser } from "@/lib/auth";
import { formatDate } from "@/lib/format";

export const metadata = {
  title: "个人中心 · 书房社区",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isDemo = user.role === "DEMO";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
      <div>
        <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
          个人中心
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          管理你的账号信息与书房设置。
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
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              href: "/library?favorite=1",
              label: "我的收藏",
              description: "查看收藏过的资料",
              icon: Star,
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
              href: "/library/upload",
              label: "上传资料",
              description: "分享文档或图片组",
              icon: UploadCloud,
            },
          ].map((item) => {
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
            "查看课程、资料、学习产物与打卡统计",
            "配置复习偏好与 AI 模式",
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
            演示账号是公共体验账号，数据可能被其他访客修改。重置会清空该账号当前的课程、上传的资料及文件、收藏、关注、阅读进度、学习产物、话题、回复与打卡记录，并恢复为初始的 2 个科目、2 门示范课程与 3 份带真实文件的示例资料；普通用户的数据（包括对示范资料的收藏、阅读进度与关注）不受影响。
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

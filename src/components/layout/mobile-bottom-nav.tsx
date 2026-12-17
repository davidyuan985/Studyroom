"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV_ITEMS } from "@/lib/nav";

const SHORT_LABELS: Record<string, string> = {
  "/library": "资料库",
  "/notebook": "学习台",
  "/community": "社区",
  "/checkin": "打卡",
  "/profile": "我的",
};

/**
 * 移动端底部固定导航：拇指可达的五个主模块入口。
 * 资料详情阅读页使用右下角 AI 悬浮按钮，因此在该页面隐藏底部导航。
 */
export function MobileBottomNav() {
  const pathname = usePathname();
  const isReaderPage = /^\/library\/(?!courses(?:\/|$)|upload(?:\/|$))[^/]+$/.test(
    pathname,
  );
  if (isReaderPage) return null;

  return (
    <nav
      aria-label="移动端底部导航"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 shadow-[0_-4px_16px_rgba(60,48,36,0.06)] backdrop-blur md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto grid max-w-md grid-cols-5 px-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-none transition ${
                active
                  ? "font-medium text-accent"
                  : "text-ink-soft hover:text-ink"
              }`}
            >
              <span
                className={`flex h-7 w-12 items-center justify-center rounded-full transition ${
                  active ? "bg-accent/10" : ""
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              {SHORT_LABELS[item.href] ?? item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

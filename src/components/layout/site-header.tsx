"use client";

import { BookOpen, LogOut, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { logoutAction } from "@/actions/auth";
import { NAV_ITEMS } from "@/lib/nav";

export type HeaderUser = {
  displayName: string;
  username: string;
  role: "USER" | "DEMO";
};

export function SiteHeader({ user }: { user: HeaderUser | null }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-white">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="font-serif text-lg font-semibold tracking-wide text-ink">
            书房社区
          </span>
        </Link>

        <nav
          className="hidden items-center gap-1 md:flex"
          aria-label="主导航"
        >
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-accent/10 font-medium text-accent"
                    : "text-ink-soft hover:bg-paper-deep/70 hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                href="/profile"
                className="flex items-center gap-2 rounded-full border border-line bg-card py-1.5 pl-1.5 pr-3 text-sm text-ink transition hover:border-accent/50"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-paper-deep text-xs font-medium text-accent">
                  {user.displayName.slice(0, 1)}
                </span>
                <span className="max-w-24 truncate">{user.displayName}</span>
              </Link>
              <form action={logoutAction}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-sm text-ink-soft transition hover:bg-paper-deep/70 hover:text-accent"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  退出
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm text-ink-soft transition hover:bg-paper-deep/70 hover:text-ink"
              >
                登录
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
              >
                注册
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-card text-ink transition hover:border-accent/50 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "关闭菜单" : "打开菜单"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen ? (
        <div
          id="mobile-nav"
          className="border-t border-line bg-card/95 px-4 pb-4 pt-2 backdrop-blur md:hidden"
        >
          <nav className="flex flex-col" aria-label="移动端导航">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition ${
                    active
                      ? "bg-accent/10 font-medium text-accent"
                      : "text-ink-soft hover:bg-paper-deep/70 hover:text-ink"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-3 border-t border-line pt-3">
            {user ? (
              <div className="flex items-center justify-between gap-3">
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 text-sm text-ink"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-paper-deep text-xs font-medium text-accent">
                    {user.displayName.slice(0, 1)}
                  </span>
                  <span className="max-w-36 truncate">{user.displayName}</span>
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm text-ink-soft transition hover:border-accent/50 hover:text-accent"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    退出登录
                  </button>
                </form>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl border border-line px-4 py-2.5 text-center text-sm text-ink transition hover:border-accent/50"
                >
                  登录
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl bg-accent px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-accent-deep"
                >
                  注册
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

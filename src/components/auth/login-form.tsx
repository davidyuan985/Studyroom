"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { loginAction } from "@/actions/auth";
import type { AuthActionState } from "@/lib/validation";

const inputClassName =
  "w-full rounded-xl border border-[#E6DCCB] bg-white/80 px-4 py-2.5 text-sm text-[#2E2A24] outline-none transition placeholder:text-[#A89C8B] focus:border-[#8C6A4A] focus:ring-2 focus:ring-[#8C6A4A]/20";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    loginAction,
    {},
  );

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label
          htmlFor="username"
          className="mb-1.5 block text-sm font-medium text-[#4A4238]"
        >
          用户名
        </label>
        <input
          id="username"
          name="username"
          type="text"
          required
          autoComplete="username"
          placeholder="请输入用户名"
          className={inputClassName}
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-sm font-medium text-[#4A4238]"
        >
          密码
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="请输入密码"
          className={inputClassName}
        />
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-xl border border-[#E9C3BE] bg-[#FDF3F1] px-4 py-2.5 text-sm text-[#B4544A]"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#8C6A4A] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#6F5138] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {pending ? "正在登录…" : "登录"}
      </button>
    </form>
  );
}

"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { registerAction } from "@/actions/auth";
import type { AuthActionState } from "@/lib/validation";

const inputClassName =
  "w-full rounded-xl border border-[#E6DCCB] bg-white/80 px-4 py-2.5 text-sm text-[#2E2A24] outline-none transition placeholder:text-[#A89C8B] focus:border-[#8C6A4A] focus:ring-2 focus:ring-[#8C6A4A]/20";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    registerAction,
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
          placeholder="3–20 位字母、数字或下划线"
          className={inputClassName}
        />
        <p className="mt-1.5 text-xs text-[#8B8173]">
          将作为登录账号，注册后不可修改。
        </p>
      </div>

      <div>
        <label
          htmlFor="displayName"
          className="mb-1.5 block text-sm font-medium text-[#4A4238]"
        >
          昵称 <span className="font-normal text-[#8B8173]">（选填）</span>
        </label>
        <input
          id="displayName"
          name="displayName"
          type="text"
          autoComplete="nickname"
          placeholder="留空则使用用户名"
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
          autoComplete="new-password"
          placeholder="至少 6 位"
          className={inputClassName}
        />
      </div>

      <div>
        <label
          htmlFor="confirmPassword"
          className="mb-1.5 block text-sm font-medium text-[#4A4238]"
        >
          确认密码
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          autoComplete="new-password"
          placeholder="再输入一次密码"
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
        {pending ? "正在创建书房…" : "注册并进入书房"}
      </button>
    </form>
  );
}

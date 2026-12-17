"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useActionState } from "react";
import { demoLoginAction } from "@/actions/auth";
import type { AuthActionState } from "@/lib/validation";

export function DemoLoginButton({
  className = "",
  label = "一键体验演示账号",
}: {
  className?: string;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState<AuthActionState, FormData>(
    demoLoginAction,
    {},
  );

  return (
    <form action={formAction} className="w-full">
      <button
        type="submit"
        disabled={pending}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#8C6A4A] px-5 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-[#6F5138] disabled:cursor-not-allowed disabled:opacity-70 ${className}`}
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )}
        {pending ? "正在整理书房…" : label}
      </button>
      {state.error ? (
        <p
          role="alert"
          className="mt-2 rounded-xl border border-[#E9C3BE] bg-[#FDF3F1] px-3 py-2 text-sm text-[#B4544A]"
        >
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

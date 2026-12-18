"use client";

import { Loader2, RotateCcw } from "lucide-react";
import { useActionState } from "react";
import { resetDemoAction } from "@/actions/demo";
import type { DemoResetState } from "@/lib/validation";

export function DemoResetButton() {
  const [state, formAction, pending] = useActionState<DemoResetState, FormData>(
    resetDemoAction,
    {},
  );

  return (
    <form
      action={formAction}
      onSubmit={(event) => {
        const confirmed = window.confirm(
          "将清空演示账号当前所有学习记录并恢复初始的 7 门课程与 107 份真实学习资料，是否继续？",
        );
        if (!confirmed) event.preventDefault();
      }}
      className="mt-4"
    >
      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/5 px-4 py-2.5 text-sm font-medium text-accent transition hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-70"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
        )}
        {pending ? "正在重置…" : "重置演示数据"}
      </button>

      {state.success ? (
        <p
          role="status"
          className="mt-3 rounded-xl border border-sage/30 bg-sage/10 px-4 py-2.5 text-sm text-[#4f6f5e]"
        >
          {state.success}
        </p>
      ) : null}
      {state.error ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[#E9C3BE] bg-[#FDF3F1] px-4 py-2.5 text-sm text-danger"
        >
          {state.error}
        </p>
      ) : null}
    </form>
  );
}

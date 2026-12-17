import { BookOpen } from "lucide-react";
import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6EF] px-4 py-10 text-[#2E2A24]">
      <Link href="/" className="mb-2 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#8C6A4A] text-white">
          <BookOpen className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="font-serif text-xl font-semibold tracking-wide">
          书房社区
        </span>
      </Link>
      <p className="mb-6 text-xs text-[#8B8173]">
        跨专业学习资料与 AI 复习社区
      </p>

      <div className="w-full max-w-md rounded-2xl border border-[#E6DCCB] bg-[#FFFDF9] p-6 shadow-sm sm:p-8">
        {children}
      </div>

      <Link
        href="/"
        className="mt-6 text-sm text-[#6F665A] transition hover:text-[#8C6A4A]"
      >
        ← 返回首页
      </Link>
    </div>
  );
}

import { BookOpen } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-paper-deep/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-ink-soft sm:flex-row sm:px-6">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>书房社区 · 为跨专业学习者打造的书房</span>
        </div>
        <p>资料沉淀 · AI 复习 · 互助打卡</p>
      </div>
    </footer>
  );
}

import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "书房社区 · 跨专业学习资料与 AI 复习社区",
    template: "%s",
  },
  description:
    "面向大学生的跨专业学习资料与 AI 复习社区：整理课程资料、书籍文章与通用资料，沉淀学习产物，互助打卡。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-paper font-sans text-ink">
        {children}
      </body>
    </html>
  );
}

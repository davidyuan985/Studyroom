import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "书房社区 · 跨专业学习资料与 AI 复习社区",
  description: "面向大学生的跨专业学习资料与 AI 复习社区",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}

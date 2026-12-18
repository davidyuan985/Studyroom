import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoLoginButton } from "@/components/auth/demo-login-button";
import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth";
import { DEMO_CREDENTIALS } from "@/lib/demo-data";

export const metadata = {
  title: "登录 · 书房社区",
};

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-semibold text-[#2E2A24]">
          回到书房
        </h1>
        <p className="mt-1.5 text-sm text-[#6F665A]">
          登录后继续整理你的跨专业书房。
        </p>
      </div>

      <LoginForm />

      <div className="my-6 flex items-center gap-3 text-xs text-[#A89C8B]">
        <span className="h-px flex-1 bg-[#E6DCCB]" />
        或
        <span className="h-px flex-1 bg-[#E6DCCB]" />
      </div>

      <DemoLoginButton />

      <div className="mt-4 rounded-xl border border-[#E6DCCB] bg-[#FAF6EF] px-4 py-3 text-xs leading-relaxed text-[#6F665A]">
        <p>
          演示账号：
          <span className="font-medium text-[#4A4238]">
            {DEMO_CREDENTIALS.username}
          </span>
          {" / "}
          <span className="font-medium text-[#4A4238]">
            {DEMO_CREDENTIALS.password}
          </span>
        </p>
        <p className="mt-1">
          初始为干净的空白书房，不预置任何资料；登录后可上传自己的学习资料并体验完整功能。演示账号为公共账号，数据可能被其他访客修改，可在个人中心重置。
        </p>
      </div>

      <p className="mt-6 text-center text-sm text-[#6F665A]">
        还没有账号？
        <Link
          href="/register"
          className="ml-1 font-medium text-[#8C6A4A] underline-offset-4 hover:underline"
        >
          注册一间自己的书房
        </Link>
      </p>
    </div>
  );
}

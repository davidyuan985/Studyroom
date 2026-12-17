import Link from "next/link";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { getCurrentUser } from "@/lib/auth";

export const metadata = {
  title: "注册 · 书房社区",
};

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect("/");

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-2xl font-semibold text-[#2E2A24]">
          开一间自己的书房
        </h1>
        <p className="mt-1.5 text-sm text-[#6F665A]">
          创建账号，把不同专业的资料与复习进度收进同一个书房。
        </p>
      </div>

      <RegisterForm />

      <p className="mt-6 text-center text-sm text-[#6F665A]">
        已经有账号？
        <Link
          href="/login"
          className="ml-1 font-medium text-[#8C6A4A] underline-offset-4 hover:underline"
        >
          去登录
        </Link>
      </p>
    </div>
  );
}

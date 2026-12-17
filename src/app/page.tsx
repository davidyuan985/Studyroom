import { logoutAction } from "@/actions/auth";
import { getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 p-8">
      <h1 className="text-2xl font-semibold">书房社区</h1>
      {user ? (
        <div className="flex flex-col items-center gap-3">
          <p className="text-sm text-neutral-600">
            你好，{user.displayName}（{user.username}）
          </p>
          <form action={logoutAction}>
            <button
              type="submit"
              className="rounded-lg border border-neutral-300 px-4 py-1.5 text-sm transition hover:bg-neutral-100"
            >
              退出登录
            </button>
          </form>
        </div>
      ) : (
        <p className="text-sm text-neutral-500">项目初始化完成</p>
      )}
    </main>
  );
}

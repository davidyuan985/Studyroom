import { Bell } from "lucide-react";
import { redirect } from "next/navigation";
import { NotificationList } from "@/components/community/notification-list";
import { getCurrentUser } from "@/lib/auth";
import { listNotifications } from "@/lib/community/queries";

export const metadata = {
  title: "消息通知 · 书房社区",
};

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const result = await listNotifications(user.id);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
            <Bell className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
              消息通知
            </h1>
            <p className="mt-0.5 text-sm text-ink-soft">
              同学在话题或回复中提到你时，会在这里提醒。
            </p>
          </div>
        </div>
      </header>

      <NotificationList
        initialItems={result.items}
        initialUnreadCount={result.unreadCount}
      />
    </div>
  );
}

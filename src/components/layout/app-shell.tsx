import type { CurrentUser } from "@/lib/auth";
import { getUnreadNotificationCount } from "@/lib/community/queries";
import { MobileBottomNav } from "./mobile-bottom-nav";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export async function AppShell({
  user,
  children,
}: {
  user: CurrentUser | null;
  children: React.ReactNode;
}) {
  const unreadCount = user ? await getUnreadNotificationCount(user.id) : 0;

  return (
    <div
      className={`flex min-h-screen flex-col ${
        user ? "pb-16 md:pb-0" : ""
      }`}
    >
      <SiteHeader
        unreadCount={unreadCount}
        user={
          user
            ? {
                displayName: user.displayName,
                username: user.username,
                role: user.role,
              }
            : null
        }
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      {user ? <MobileBottomNav /> : null}
    </div>
  );
}

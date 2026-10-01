import { PageHeader } from "@/components/AppShell";
import { listNotifications } from "@/lib/services";
import { getT } from "@/lib/locale";
import { NotificationsView, MarkAllRead } from "./NotificationsList";

export const dynamic = "force-dynamic";

/** Bildirişlər, as in the app: icon rows, unread ones bold with a green dot,
 *  and "mark all read" up top while anything is unread (on a laptop it moves
 *  into the side panel, with a filter by kind). */
export default async function NotificationsPage() {
  const [t, res] = await Promise.all([
    getT(),
    listNotifications({ per_page: 50 }).catch(() => ({ data: [], unread_count: 0 })),
  ]);
  const items = res.data ?? [];
  const unread = res.unread_count ?? items.filter((n) => !n.read_at).length;
  return (
    <div>
      <PageHeader
        title={t.notifications.title}
        actions={
          unread > 0 ? (
            <span className="lg:hidden">
              <MarkAllRead />
            </span>
          ) : undefined
        }
      />
      <NotificationsView items={items} unread={unread} />
    </div>
  );
}

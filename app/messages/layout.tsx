import { AppShell, type Section } from "@/components/AppShell";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { ConversationRows } from "./ConversationRows";
import { getConversations, toRows } from "./conversations";

/** How many conversations the laptop's side list holds (one page). */
const RAIL_SIZE = 100;

// Chat lives outside the role areas so anyone can reach it. We render it inside
// the shared shell, picking the section that matches the account's primary area
// (admin → admin, otherwise the unified member section) so the chrome (sidebar,
// header, notifications) stays consistent with where they came from.
//
// On a laptop it is a split view: the conversations on the left, the open chat
// (or a "choose one" note) on the right, both filling the window and
// scrolling on their own. A phone gets the list and the chat as separate
// screens, so the side list is hidden there.
export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const section: Section = user.roles.includes("admin") ? "admin" : "member";
  const [t, locale, list] = await Promise.all([
    getT(),
    getLocale(),
    // Best-effort: the chat still opens if the list call fails.
    getConversations(1, RAIL_SIZE).catch(() => null),
  ]);
  const rows = list ? toRows(list.items, user.id, t.messages.conversation, locale, { me: t.messages.previewMe, photo: t.messages.previewPhoto }) : [];

  return (
    <AppShell section={section} user={user}>
      <div className="lg:grid lg:h-[calc(100dvh-112px)] lg:min-h-[24rem] lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-5">
        <aside className="hidden min-h-0 flex-col overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--card)] shadow-[var(--shadow-card)] lg:flex">
          <div className="shrink-0 border-b border-[var(--border)] px-4 py-3 text-[15px] font-extrabold">{t.messages.title}</div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {rows.length > 0 ? (
              <ConversationRows rows={rows} variant="rail" />
            ) : (
              <p className="px-4 py-6 text-center text-sm text-[var(--muted)]">{t.messages.emptyList}</p>
            )}
          </div>
        </aside>
        <div className="min-w-0 lg:min-h-0">{children}</div>
      </div>
    </AppShell>
  );
}

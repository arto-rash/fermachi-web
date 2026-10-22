import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Empty, Icon } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { ConversationRows } from "./ConversationRows";
import { getConversations, toRows } from "./conversations";

export const dynamic = "force-dynamic";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [user, t, locale, list] = await Promise.all([requireUser(), getT(), getLocale(), getConversations(page, PAGE_SIZE)]);
  const rows = toRows(list.items, user.id, t.messages.conversation, locale, { me: t.messages.previewMe, photo: t.messages.previewPhoto });

  return (
    <div className="mx-auto max-w-[720px] lg:h-full lg:max-w-none">
      <PageHeader title={t.messages.title} />

      {/* Phone: the list. A laptop has it on the left already (layout), so the
          right side asks to pick a conversation. */}
      <div className="lg:hidden">
        {rows.length === 0 ? (
          <Empty icon="chat" title={t.messages.emptyList} hint={t.messages.emptyListHint} />
        ) : (
          <>
            <ConversationRows rows={rows} variant="page" />
            <Pagination
              meta={list.meta}
              basePath="/messages"
              labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
            />
          </>
        )}
      </div>

      <div className="hidden h-full flex-col items-center justify-center rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-8 text-center shadow-[var(--shadow-card)] lg:flex">
        {rows.length === 0 ? (
          <Empty icon="chat" title={t.messages.emptyList} hint={t.messages.emptyListHint} />
        ) : (
          <>
            <span className="grid h-16 w-16 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
              <Icon name="chat" size={28} />
            </span>
            <div className="mt-4 text-base font-extrabold">{t.messages.pickChat}</div>
            <p className="mt-1 max-w-[280px] text-sm text-[var(--muted)]">{t.messages.pickChatHint}</p>
          </>
        )}
      </div>
    </div>
  );
}

import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { SearchBox } from "@/components/admin/SearchBox";
import { Avatar, Card } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminListConversations, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

export default async function AdminConversationsList({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  await requireRole("admin");
  const { page: pageParam, q: qParam } = await searchParams;
  const page = toPage(pageParam);
  const q = param(qParam);
  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    adminListConversations({ page, per_page: PAGE_SIZE, q }),
  ]);
  const conversations = pickArray(res);

  return (
    <div>
      <PageHeader title={t.support.convTitle} subtitle={t.support.convSub} />

      <div className="mb-4">
        <SearchBox placeholder={t.admin.table.searchConversations} clearLabel={t.admin.table.clear} />
      </div>

      <Card>
        {conversations.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{q ? t.admin.table.noResults : t.support.convEmpty}</div>
        ) : (
          <ul className="divide-y">
            {conversations.map((c) => {
              const parts = c.participants ?? [];
              const names = parts.map((p) => p.name).filter(Boolean).join("  ↔  ") || t.messages.conversation;
              return (
                <li key={c.id}>
                  <Link href={`/admin/conversations/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--background)]">
                    <Avatar name={parts[0]?.name ?? "?"} src={parts[0]?.avatar_url} color="#1f6b3a" />
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{names}</div>
                      {c.subject && <div className="truncate text-xs text-[var(--muted)]">{c.subject}</div>}
                    </div>
                    <div className="text-xs text-[var(--muted)]">{c.last_message_at ? fmtTime(c.last_message_at, locale) : ""}</div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          meta={res.meta}
          basePath="/admin/conversations"
          params={{ q }}
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}

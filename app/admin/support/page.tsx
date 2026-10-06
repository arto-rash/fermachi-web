import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Avatar, Card } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminInboxCounts, adminListSupport, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

// Awaiting = open and the member spoke last: the queue that needs a reply.
const TABS = ["awaiting", "open", "resolved", "all"] as const;
type Tab = (typeof TABS)[number];

export default async function AdminSupportList({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; q?: string }>;
}) {
  await requireRole("admin");
  const { page: pageParam, status: statusParam, q: qParam } = await searchParams;
  const page = toPage(pageParam);
  const status: Tab = TABS.includes(statusParam as Tab) ? (statusParam as Tab) : "awaiting";
  const q = param(qParam);

  const [t, locale, res, inbox] = await Promise.all([
    getT(),
    getLocale(),
    adminListSupport(status, { page, per_page: PAGE_SIZE, q }),
    adminInboxCounts().catch(() => null),
  ]);
  const threads = pickArray(res);

  const tabLabel: Record<Tab, string> = {
    awaiting: t.admin.table.awaiting,
    open: t.support.tabOpen,
    resolved: t.support.tabResolved,
    all: t.support.tabAll,
  };

  return (
    <div>
      <PageHeader title={t.support.adminTitle} subtitle={t.support.threadsN(res.meta.total)} />

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={t.admin.table.searchSupport} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={status}
          basePath="/admin/support"
          params={{ status: status === "awaiting" ? undefined : status, q }}
          options={TABS.map((tab) => ({
            value: tab,
            label: tabLabel[tab],
            count: tab === "awaiting" ? inbox?.support_awaiting : undefined,
          }))}
        />
      </div>

      <Card>
        {threads.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{status === "awaiting" && !q ? t.admin.inbox.allClear : status === "open" && !q ? t.support.adminEmpty : t.admin.table.noResults}</div>
        ) : (
          <ul className="divide-y">
            {threads.map((th) => (
              <li key={th.id}>
                <Link href={`/admin/support/${th.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--background)]">
                  <Avatar name={th.user?.name ?? "?"} src={th.user?.avatar_url} color="#1f6b3a" />
                  <div className="min-w-0 flex-1">
                    <div className="font-medium flex items-center gap-2">
                      {th.user?.name ?? ""}
                      {th.status === "resolved" && (
                        <span className="badge badge-gray">{t.support.statusResolved}</span>
                      )}
                    </div>
                    <div className="truncate text-xs text-[var(--muted)]">{th.latest_message?.body ?? ""}</div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="text-xs text-[var(--muted)]">{th.last_message_at ? fmtTime(th.last_message_at, locale) : ""}</div>
                    {th.unread_count > 0 && <span className="badge badge-green">{th.unread_count}</span>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Pagination
          meta={res.meta}
          basePath="/admin/support"
          params={{ status: status === "awaiting" ? undefined : status, q }}
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}

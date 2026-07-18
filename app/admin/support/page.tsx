import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { Avatar, Card } from "@/components/ui";
import { fmtTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { adminListSupport, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { PAGE_SIZE, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

const TABS = ["open", "resolved", "all"] as const;
type Tab = (typeof TABS)[number];

export default async function AdminSupportList({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string }>;
}) {
  await requireRole("admin");
  const { page: pageParam, status: statusParam } = await searchParams;
  const page = toPage(pageParam);
  // Open is the actionable queue and stays the default; resolved (previous)
  // threads were unreachable before because the list never sent a status.
  const status: Tab = TABS.includes(statusParam as Tab) ? (statusParam as Tab) : "open";

  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    adminListSupport(status, { page, per_page: PAGE_SIZE }),
  ]);
  const threads = pickArray(res);

  const tabLabel: Record<Tab, string> = {
    open: t.support.tabOpen,
    resolved: t.support.tabResolved,
    all: t.support.tabAll,
  };

  return (
    <div>
      <PageHeader title={t.support.adminTitle} subtitle={t.support.threadsN(res.meta.total)} />

      <div className="flex gap-2 mb-4">
        {TABS.map((tab) => {
          const active = tab === status;
          return (
            <Link
              key={tab}
              href={tab === "open" ? "/admin/support" : `/admin/support?status=${tab}`}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                  : "bg-white border-[var(--border)] text-[var(--foreground)] hover:bg-[#f0f3ec]"
              }`}
            >
              {tabLabel[tab]}
            </Link>
          );
        })}
      </div>

      <Card>
        {threads.length === 0 ? (
          <div className="p-12 text-center text-[var(--muted)]">{t.support.adminEmpty}</div>
        ) : (
          <ul className="divide-y">
            {threads.map((th) => (
              <li key={th.id}>
                <Link href={`/admin/support/${th.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[#f6f8f3]">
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
          params={{ status: status === "open" ? undefined : status }}
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}

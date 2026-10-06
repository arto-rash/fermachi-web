import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { DateRangePicker } from "@/components/DateRangePicker";
import { Avatar } from "@/components/ui";
import { activityDetail, activityHref, activityText } from "@/lib/admin-activity";
import { fmtDateTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { listHref, PAGE_SIZE, param, toPage } from "@/lib/pagination";
import { adminActivity, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import type { AdminActivity } from "@/lib/api-types";

export const dynamic = "force-dynamic";

/** Action groups as the API filters them (prefixes, comma-separated). */
const GROUPS = {
  all: undefined,
  listings: "listing.",
  users: "user.",
  support: "support.,conversation.",
  auctions: "auction.,auction_event.",
  content: "banner.,legal.,settings.",
} as const;
type Group = keyof typeof GROUPS;

/** The action log: everything admins did, newest first, with who and when. */
export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; group?: string; q?: string; from?: string; to?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  const group: Group = sp.group && sp.group in GROUPS ? (sp.group as Group) : "all";
  const q = param(sp.q);
  const isYmd = (v?: string) => /^\d{4}-\d{2}-\d{2}$/.test(v ?? "");
  const from = isYmd(sp.from) ? sp.from : undefined;
  const to = isYmd(sp.to) ? sp.to : undefined;
  const [t, locale, res] = await Promise.all([
    getT(),
    getLocale(),
    adminActivity({ page, per_page: PAGE_SIZE, action: GROUPS[group], q, from, to }),
  ]);
  const a = t.admin.activityPage;
  const params = { group: group === "all" ? undefined : group, q, from, to };

  const columns: Column<AdminActivity>[] = [
    {
      key: "what",
      header: a.what,
      cell: (row) => {
        const detail = activityDetail(row, t);
        return (
          <span className="block min-w-0">
            <span className="block font-medium">{activityText(row, t)}</span>
            {detail && <span className="block text-xs text-[var(--muted)] break-words">{detail}</span>}
          </span>
        );
      },
    },
    {
      key: "who",
      header: a.who,
      cell: (row) => (
        <span className="inline-flex items-center gap-2 text-xs">
          <Avatar name={row.actor?.name ?? "?"} src={row.actor?.avatar_url} size={24} />
          {row.actor?.name ?? "–"}
        </span>
      ),
    },
    { key: "when", header: a.when, cell: (row) => <span className="text-xs text-[var(--muted)]">{fmtDateTime(row.created_at, locale)}</span> },
  ];

  return (
    <div>
      <PageHeader title={t.nav.activity} subtitle={a.subtitle} />

      <div className="mb-4 flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchBox placeholder={a.search} clearLabel={t.admin.table.clear} />
          <div className="flex items-center gap-2">
            <DateRangePicker from={from} to={to} />
            {(from || to) && (
              <Link href={listHref("/admin/activity", params, { from: undefined, to: undefined, page: undefined })} className="btn btn-ghost btn-sm">
                {a.clearDates}
              </Link>
            )}
          </div>
        </div>
        <FilterPills
          name="group"
          value={group}
          basePath="/admin/activity"
          params={params}
          options={(Object.keys(GROUPS) as Group[]).map((g) => ({ value: g, label: a.groups[g] }))}
        />
      </div>

      <DataTable
        columns={columns}
        rows={pickArray(res)}
        rowKey={(row) => row.id}
        rowHref={(row) => activityHref(row)}
        meta={res.meta}
        basePath="/admin/activity"
        params={params}
        empty={q || from || group !== "all" ? t.admin.table.noResults : t.admin.inbox.noActivity}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

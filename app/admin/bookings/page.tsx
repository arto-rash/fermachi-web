import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Stat, StatusBadge } from "@/components/ui";
import { adminInboxCounts, adminListBookings, adminStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import { tService, tStatus } from "@/lib/i18n";
import type { Booking } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const STATUSES = ["all", "attention", "pending", "accepted", "in_progress", "completed", "cancelled"] as const;
const SORTS = ["requested_at", "scheduled_for", "final_price"];

export default async function AdminBookings({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; attention?: string; q?: string; sort?: string; dir?: string; kind?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  // "attention" is the work inbox's filter, kept as ?attention=1 so links from
  // the home and the nav badge stay stable.
  const status = sp.attention === "1" ? "attention" : (STATUSES as readonly string[]).includes(sp.status ?? "") ? (sp.status as string) : "all";
  const attention = status === "attention";
  const apiStatus = status === "all" || attention ? undefined : status;
  const q = param(sp.q);
  const sort = SORTS.includes(sp.sort ?? "") ? sp.sort : undefined;
  const dir = sp.dir === "asc" ? "asc" : undefined;
  // Tractor jobs on their own (FLOWS.md "Traktor işi").
  const kind = sp.kind === "tractor_job" ? "tractor_job" : undefined;
  const [t, locale, res, stats, inbox] = await Promise.all([
    getT(),
    getLocale(),
    adminListBookings({ page, per_page: PAGE_SIZE, status: apiStatus, attention: attention ? 1 : undefined, q, sort, dir, kind }),
    adminStats().catch(() => null),
    adminInboxCounts().catch(() => null),
  ]);
  const bookings = pickArray(res);
  const b = t.admin.bookings;
  const total = stats?.bookings?.total ?? res.meta.total;
  const active = (stats?.bookings?.accepted ?? 0) + (stats?.bookings?.in_progress ?? 0);
  const params = { status: apiStatus, attention: attention ? 1 : undefined, q, sort, dir, kind };

  const columns: Column<Booking>[] = [
    {
      key: "booking",
      header: b.tBooking,
      sort: "requested_at",
      cell: (row) => (
        <span className="block min-w-0">
          <span className="block font-mono text-xs font-semibold">{row.reference}</span>
          <span className="block truncate text-xs text-[var(--muted)]">{row.listing?.title ?? tService(t, row.category?.slug, row.category?.name)}</span>
        </span>
      ),
    },
    { key: "customer", header: b.tFarmer, cell: (row) => <span className="text-xs">{row.customer?.name ?? "–"}</span> },
    { key: "provider", header: t.admin.booking.provider, hideOnPhone: true, cell: (row) => <span className="text-xs">{row.provider?.name ?? "–"}</span> },
    { key: "scheduled", header: b.tScheduled, sort: "scheduled_for", hideOnPhone: true, cell: (row) => <span className="text-xs">{fmtDateTime(row.scheduled_for, locale)}</span> },
    {
      key: "status",
      header: b.tStatus,
      cell: (row) => (
        <span className="inline-flex flex-col items-start gap-1">
          <StatusBadge status={row.status} />
          {row.attention_reason && (
            <span className="badge badge-amber">{t.admin.attention.booking[row.attention_reason] ?? row.attention_reason}</span>
          )}
        </span>
      ),
    },
    {
      key: "total",
      header: b.tTotal,
      sort: "final_price",
      align: "right",
      cell: (row) => <span className="font-semibold tabular-nums">{(() => {
        const v = row.final_price ?? row.agreed_price ?? row.offered_total ?? row.quoted_price;
        return v != null ? fmtMoney(v, row.currency, locale) : "–";
      })()}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title={b.title}
        subtitle={b.summary(total, active)}
        actions={<ExportMenu type="bookings" filters={{ status: apiStatus, q, attention }} />}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={b.total} value={total} />
        <Stat label={b.activeLabel} value={active} />
        <Stat label={b.cancelled} value={stats?.bookings?.cancelled ?? 0} />
        <Stat label={b.gmv} value={fmtMoney(stats?.payments?.completed_total ?? 0, undefined, locale)} />
      </div>

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={t.admin.table.searchBookings} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={status}
          basePath="/admin/bookings"
          params={{ q, sort, dir, kind }}
          options={STATUSES.map((s) => ({
            value: s,
            label: s === "all" ? t.admin.table.all : s === "attention" ? t.admin.table.attention : tStatus(t, s),
            count: s === "attention" ? inbox?.bookings_attention : s === "all" ? total : (stats?.bookings?.[s as "pending"] ?? undefined),
          }))}
          hrefFor={(s) => (s === "attention" ? { attention: 1, status: undefined } : undefined)}
        />
        <FilterPills
          name="kind"
          value={kind ?? ""}
          basePath="/admin/bookings"
          params={{ status: apiStatus, attention: attention ? 1 : undefined, q, sort, dir }}
          options={[
            { value: "", label: t.admin.table.all },
            { value: "tractor_job", label: t.tractorJob.orderShort },
          ]}
        />
      </div>

      <DataTable
        columns={columns}
        rows={bookings}
        rowKey={(row) => row.id}
        rowHref={(row) => `/admin/bookings/${row.id}`}
        meta={res.meta}
        basePath="/admin/bookings"
        params={params}
        empty={q || status !== "all" ? t.admin.table.noResults : t.admin.overview.noBookings}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

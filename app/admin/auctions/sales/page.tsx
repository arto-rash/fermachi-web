import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AuctionTabs } from "@/components/admin/AuctionTabs";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { Badge, Icon } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { adminListAuctionEvents, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import type { AuctionEvent } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const TONE: Record<string, "green" | "amber" | "red" | "blue" | "gray"> = {
  draft: "amber",
  scheduled: "blue",
  live: "green",
  closed: "gray",
  cancelled: "red",
};

/** Sales: the dated catalogues lots are filed into, drafts included. */
export default async function AdminSalesPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole("admin");
  const page = toPage((await searchParams).page);
  const [t, locale, res] = await Promise.all([getT(), getLocale(), adminListAuctionEvents({ page, per_page: PAGE_SIZE })]);
  const s = t.admin.sales;

  const columns: Column<AuctionEvent>[] = [
    {
      key: "title",
      header: s.fTitle,
      cell: (e) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium">{e.title}</span>
          {e.location && <span className="block truncate text-xs text-[var(--muted)]">{e.location}</span>}
        </span>
      ),
    },
    { key: "status", header: t.common.status, cell: (e) => <Badge tone={TONE[e.status] ?? "gray"}>{s.status[e.status] ?? e.status}</Badge> },
    { key: "starts", header: s.starts, cell: (e) => <span className="text-xs">{fmtDateTime(e.starts_at, locale)}</span> },
    { key: "lots", header: s.lots, align: "right", cell: (e) => <span className="tabular-nums">{e.lot_count ?? 0}</span> },
  ];

  return (
    <div>
      <PageHeader
        title={t.nav.adminAuctions}
        actions={
          <Link href="/admin/auctions/sales/new" className="btn btn-primary btn-sm">
            <Icon name="plus" size={16} />
            {s.newSale}
          </Link>
        }
      />
      <AuctionTabs t={t} active="sales" />
      <DataTable
        columns={columns}
        rows={pickArray(res)}
        rowKey={(e) => e.id}
        rowHref={(e) => `/admin/auctions/sales/${e.id}`}
        meta={res.meta}
        basePath="/admin/auctions/sales"
        params={{}}
        empty={s.empty}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

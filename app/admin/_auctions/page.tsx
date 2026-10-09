import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AuctionTabs } from "@/components/admin/AuctionTabs";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { FilterPills } from "@/components/admin/FilterPills";
import { SearchBox } from "@/components/admin/SearchBox";
import { Badge } from "@/components/ui";
import { adminInboxCounts, adminListAuctions } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { PAGE_SIZE, param, toPage } from "@/lib/pagination";
import type { Auction } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const TONE: Record<Auction["status"], "green" | "amber" | "red" | "blue" | "gray"> = {
  draft: "gray",
  scheduled: "blue",
  live: "green",
  sold: "green",
  reserve_not_met: "amber",
  unsold: "gray",
  cancelled: "red",
  unpaid: "red",
};

const FILTERS = ["all", "attention", "live", "scheduled", "sold", "reserve_not_met", "unsold", "unpaid", "cancelled"] as const;

/** Every auction run, in every state, for oversight. */
export default async function AdminAuctionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; status?: string; attention?: string; q?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  const filter = sp.attention === "1" ? "attention" : (FILTERS as readonly string[]).includes(sp.status ?? "") ? (sp.status as string) : "all";
  const attention = filter === "attention";
  const status = filter === "all" || attention ? undefined : filter;
  const q = param(sp.q);
  const [t, locale, res, inbox] = await Promise.all([
    getT(),
    getLocale(),
    adminListAuctions({ page, per_page: PAGE_SIZE, status, attention: attention ? 1 : undefined, q }),
    adminInboxCounts().catch(() => null),
  ]);
  const params = { status, attention: attention ? 1 : undefined, q };

  const columns: Column<Auction>[] = [
    {
      key: "lot",
      header: t.auction.lot,
      cell: (a) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium">{a.listing?.title ?? `#${a.id}`}</span>
          <span className="block truncate text-xs text-[var(--muted)]">{a.listing?.provider?.name ?? "–"}</span>
        </span>
      ),
    },
    {
      key: "status",
      header: t.common.status,
      cell: (a) => (
        <span className="inline-flex flex-col items-start gap-1">
          <Badge tone={TONE[a.status]}>{t.auction.status[a.status]}</Badge>
          {a.attention_reason && (
            <span className="badge badge-amber">{t.admin.attention.auction[a.attention_reason] ?? a.attention_reason}</span>
          )}
        </span>
      ),
    },
    {
      key: "price",
      header: t.auction.currentBid,
      cell: (a) => <span className="tabular-nums">{fmtMoney(a.current_price ?? a.starting_price, a.currency, locale)}</span>,
    },
    { key: "bids", header: t.auction.bidsHeader, hideOnPhone: true, cell: (a) => <span className="tabular-nums">{a.bid_count}</span> },
    {
      key: "runs",
      header: t.auction.attemptsTitle,
      hideOnPhone: true,
      cell: (a) => (
        <span className="tabular-nums text-[var(--muted)]">{a.run_no != null && a.runs_allowed != null ? `${a.run_no} / ${a.runs_allowed}` : "–"}</span>
      ),
    },
    { key: "ends", header: t.auction.endsAt, cell: (a) => <span className="text-xs text-[var(--muted)]">{fmtDateTime(a.ends_at, locale)}</span> },
    {
      key: "edit",
      header: "",
      align: "right",
      interactive: true,
      // Correcting a lot is only offered while it can still be corrected: one
      // bid and it is frozen for everyone.
      cell: (a) =>
        a.bid_count === 0 ? (
          <Link href={`/admin/auctions/${a.id}/edit`} className="btn btn-outline btn-sm">
            {t.common.edit}
          </Link>
        ) : null,
    },
  ];

  return (
    <div>
      <PageHeader title={t.nav.adminAuctions} subtitle={t.auction.subtitle} />
      <AuctionTabs t={t} active="lots" />

      <div className="mb-4 flex flex-col gap-3">
        <SearchBox placeholder={t.admin.table.searchAuctions} clearLabel={t.admin.table.clear} />
        <FilterPills
          name="status"
          value={filter}
          basePath="/admin/auctions"
          params={{ q }}
          options={FILTERS.map((f) => ({
            value: f,
            label: f === "all" ? t.admin.table.all : f === "attention" ? t.admin.table.attention : t.auction.status[f],
            count: f === "attention" ? inbox?.auctions_attention : undefined,
          }))}
          hrefFor={(f) => (f === "attention" ? { attention: 1, status: undefined } : undefined)}
        />
      </div>

      <DataTable
        columns={columns}
        rows={res.data}
        rowKey={(a) => a.id}
        rowHref={(a) => `/auctions/${a.id}`}
        meta={res.meta}
        basePath="/admin/auctions"
        params={params}
        empty={q || filter !== "all" ? t.admin.table.noResults : t.auction.mineEmpty}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { DataTable, type Column } from "@/components/admin/DataTable";
import { HistoryCard } from "@/components/admin/HistoryCard";
import { Badge, Icon } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { adminListAuctions, getAuctionEvent } from "@/lib/services";
import { requireRole } from "@/lib/session";
import type { Auction } from "@/lib/api-types";
import { SaleForm } from "../SaleForm";

export const dynamic = "force-dynamic";

/** One sale: its details (editable), publish, and the lots filed into it. */
export default async function SalePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("admin");
  const { id } = await params;
  const page = toPage((await searchParams).page);
  const saleId = Number(id);
  if (!Number.isInteger(saleId)) notFound();

  const [t, locale] = await Promise.all([getT(), getLocale()]);
  let sale;
  try {
    sale = await getAuctionEvent(String(saleId));
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const lots = await adminListAuctions({ event_id: saleId, page, per_page: PAGE_SIZE });
  const s = t.admin.sales;

  const columns: Column<Auction>[] = [
    {
      key: "lot",
      header: t.auction.lot,
      cell: (a) => (
        <span className="block min-w-0">
          <span className="block truncate font-medium">
            {a.lot_number != null ? `#${a.lot_number} · ` : ""}
            {a.listing?.title ?? `#${a.id}`}
          </span>
          <span className="block truncate text-xs text-[var(--muted)]">{a.listing?.provider?.name ?? "–"}</span>
        </span>
      ),
    },
    { key: "status", header: t.common.status, cell: (a) => <Badge tone="gray">{t.auction.status[a.status]}</Badge> },
    { key: "price", header: t.auction.currentBid, cell: (a) => <span className="tabular-nums">{fmtMoney(a.current_price ?? a.starting_price, a.currency, locale)}</span> },
    { key: "ends", header: t.auction.endsAt, hideOnPhone: true, cell: (a) => <span className="text-xs text-[var(--muted)]">{fmtDateTime(a.ends_at, locale)}</span> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={sale.title}
        subtitle={s.status[sale.status] ?? sale.status}
        actions={
          sale.status !== "draft" ? (
            <Link href={`/auctions/sales/${sale.slug}`} className="btn btn-outline btn-sm">
              {t.auction.viewSale}
            </Link>
          ) : undefined
        }
      />
      <SaleForm sale={sale} />

      <div>
        <div className="mb-3 flex items-center gap-3">
          <h2 className="flex-1 text-lg font-bold">{s.lotCount(lots.meta.total)}</h2>
          {["draft", "scheduled"].includes(sale.status) && (
            <Link href={`/admin/listings/new?sale=${sale.id}`} className="btn btn-outline btn-sm">
              <Icon name="plus" size={16} />
              {s.addLot}
            </Link>
          )}
        </div>
        <DataTable
          columns={columns}
          rows={lots.data}
          rowKey={(a) => a.id}
          rowHref={(a) => (a.bid_count === 0 ? `/admin/auctions/${a.id}/edit` : `/auctions/${a.id}`)}
          meta={lots.meta}
          basePath={`/admin/auctions/sales/${sale.id}`}
          params={{}}
          empty={
            <span>
              {s.noLots}
              <br />
              {s.addLotHint}
            </span>
          }
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </div>

      <HistoryCard subjectType="auction_event" subjectId={sale.id} />
    </div>
  );
}

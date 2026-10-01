import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Badge, Card, Empty } from "@/components/ui";
import { Pagination } from "@/components/Pagination";
import { adminListAuctions } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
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

/** Every auction run, in every state, for oversight. */
export default async function AdminAuctionsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("admin");
  const sp = await searchParams;
  const page = toPage(sp.page);
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const res = await adminListAuctions({ page, per_page: PAGE_SIZE });

  return (
    <div>
      <PageHeader title={t.nav.adminAuctions} subtitle={t.auction.subtitle} />
      <Card className="overflow-hidden">
        {res.data.length === 0 ? (
          <div className="p-4">
            <Empty icon="gavel" title={t.auction.mineEmpty} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)]">
                <tr className="border-b border-[var(--border)]">
                  <th className="px-4 py-3">{t.auction.lot}</th>
                  <th className="px-4 py-3">{t.common.status}</th>
                  <th className="px-4 py-3">{t.auction.currentBid}</th>
                  <th className="px-4 py-3">{t.auction.bids(0).replace("0 ", "")}</th>
                  <th className="px-4 py-3">{t.auction.attemptsTitle}</th>
                  <th className="px-4 py-3">{t.auction.endsAt}</th>
                  <th className="px-4 py-3">{t.auction.seller}</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {res.data.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--background)]">
                    <td className="px-4 py-3">
                      <Link href={`/auctions/${a.id}`} className="font-medium hover:underline">
                        {a.listing?.title ?? `#${a.id}`}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={TONE[a.status]}>{t.auction.status[a.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {fmtMoney(a.current_price ?? a.starting_price, a.currency, locale)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{a.bid_count}</td>
                    <td className="px-4 py-3 tabular-nums text-[var(--muted)]">
                      {a.run_no != null && a.runs_allowed != null ? `${a.run_no} / ${a.runs_allowed}` : "–"}
                    </td>
                    <td className="px-4 py-3 text-[var(--muted)]">{fmtDateTime(a.ends_at, locale)}</td>
                    <td className="px-4 py-3 text-[var(--muted)]">{a.listing?.provider?.name ?? "–"}</td>
                    <td className="px-4 py-3 text-right">
                      {/* Correcting a lot is only offered while it can still be
                          corrected: one bid and it is frozen for everyone. */}
                      {a.bid_count === 0 && (
                        <Link href={`/admin/auctions/${a.id}/edit`} className="btn btn-outline btn-sm">
                          {t.common.edit}
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          meta={res.meta}
          basePath="/admin/auctions"
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}

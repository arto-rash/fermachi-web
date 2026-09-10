import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AuctionCard } from "@/components/AuctionCard";
import { Card, Empty } from "@/components/ui";
import { Pagination } from "@/components/Pagination";
import { listMyAuctions, type MyAuctionsRole } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";

export const dynamic = "force-dynamic";

const ROLES: MyAuctionsRole[] = ["selling", "bidding", "watching"];

/** Hərraclarım: the lots this member sells, bids on, or watches. */
export default async function MyAuctionsPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; page?: string }>;
}) {
  await requireUser();
  const sp = await searchParams;
  const role = (ROLES.includes(sp.role as MyAuctionsRole) ? sp.role : "selling") as MyAuctionsRole;
  const page = toPage(sp.page);
  const t = await getT();

  const res = await listMyAuctions(role, { page, per_page: PAGE_SIZE });

  return (
    <div>
      <PageHeader title={t.auction.mine} subtitle={t.auction.subtitle} />

      <div className="mb-4 flex gap-2 overflow-x-auto no-scrollbar">
        {ROLES.map((r) => (
          <Link
            key={r}
            href={`/farmer/auctions?role=${r}`}
            className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
              role === r
                ? "bg-[var(--primary)] border-[var(--primary)] text-white"
                : "bg-white border-[var(--border)] hover:bg-[#f0f3ec]"
            }`}
          >
            {t.auction.mineTabs[r]}
          </Link>
        ))}
      </div>

      {res.data.length === 0 ? (
        <Card className="p-4">
          <Empty
            icon="gavel"
            title={t.auction.mineEmpty}
            hint={role === "selling" ? t.auction.mineEmptyHint : undefined}
            action={
              role === "selling" ? (
                <Link href="/farmer/listings" className="btn btn-primary btn-sm">
                  {t.owner.fleet.add}
                </Link>
              ) : (
                <Link href="/auctions" className="btn btn-primary btn-sm">
                  {t.auction.browse}
                </Link>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
          {res.data.map((a) => (
            <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
          ))}
        </div>
      )}

      <Pagination
        meta={res.meta}
        basePath="/farmer/auctions"
        params={{ role }}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

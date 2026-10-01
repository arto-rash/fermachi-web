import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { AuctionCard } from "@/components/AuctionCard";
import { Empty, pillClass } from "@/components/ui";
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
      <PageHeader title={t.auction.mine} />

      <div className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0">
        {ROLES.map((r) => (
          <Link
            key={r}
            href={`/auctions/mine?role=${r}`}
            className={pillClass(role === r)}
          >
            {t.auction.mineTabs[r]}
          </Link>
        ))}
      </div>

      {res.data.length === 0 ? (
        <Empty
            icon="gavel"
            title={t.auction.mineEmpty}
            hint={role === "selling" ? t.auction.mineEmptyHint : undefined}
            action={
              role === "selling" ? (
                <Link href="/listings" className="btn btn-primary btn-sm">
                  {t.owner.fleet.add}
                </Link>
              ) : (
                <Link href="/auctions" className="btn btn-primary btn-sm">
                  {t.auction.browse}
                </Link>
              )
            }
          />
      ) : (
        <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
          {res.data.map((a) => (
            <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
          ))}
        </div>
      )}

      <Pagination
        meta={res.meta}
        basePath="/auctions/mine"
        params={{ role }}
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

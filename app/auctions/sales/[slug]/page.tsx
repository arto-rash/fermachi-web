import type { Metadata } from "next";
import { abs } from "@/lib/site";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { AuctionCard } from "@/components/AuctionCard";
import { Card, Chevron, Icon } from "@/components/ui";
import { Countdown } from "@/components/Countdown";
import { GuestBar } from "@/components/GuestBar";
import { ApiError } from "@/lib/api";
import { getAuctionEvent, listAuctionEventLots } from "@/lib/services";
import { getCurrentUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

/** A dated sale is a page worth finding: it names the event and its lots. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const sale = await getAuctionEvent(slug);
    return {
      title: sale.title,
      description: sale.description?.trim()?.slice(0, 180) || undefined,
      alternates: { canonical: `/auctions/sales/${sale.slug}` },
      openGraph: {
        type: "website",
        title: sale.title,
        url: abs(`/auctions/sales/${sale.slug}`),
        images: sale.photo_url ? [{ url: sale.photo_url }] : undefined,
      },
    };
  } catch {
    return { title: "–", robots: { index: false, follow: false } };
  }
}


/**
 * One sale: the catalogue a buyer plans around. The countdown to the sale
 * date leads, because that is the question every visitor arrives with, and
 * the lots underneath already take bids.
 */
export default async function SalePage({ params }: { params: Promise<{ slug: string }> }) {
  const user = await getCurrentUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { slug } = await params;

  let sale;
  let lots;
  try {
    [sale, lots] = await Promise.all([getAuctionEvent(slug), listAuctionEventLots(slug, { per_page: 24 })]);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const open = sale.status === "scheduled" || sale.status === "live";
  const counting = sale.status === "scheduled" ? sale.starts_at : sale.ends_at;

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/auctions" className="inline-flex items-center gap-1 hover:text-[var(--foreground)]">
          <Chevron dir="left" size={13} /> {t.auction.title}
        </Link>
      </div>
      <PageHeader title={sale.title} subtitle={sale.location ?? undefined} />
      {!user && <GuestBar next={`/auctions/sales/${sale.slug}`} reason="bid" />}

      <div className="grid lg:grid-cols-[1fr_320px] gap-4 mb-6">
        <Card className="p-5 space-y-3">
          {sale.description && <p className="text-sm whitespace-pre-wrap">{sale.description}</p>}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
            {sale.location && (
              <div>
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">{t.auction.saleLocation}</dt>
                <dd className="font-medium mt-0.5">{sale.location}</dd>
              </div>
            )}
            <div>
              <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">{t.auction.endsAt}</dt>
              <dd className="font-medium mt-0.5">{fmtDateTime(sale.ends_at, locale)}</dd>
            </div>
            {sale.inspection_note && (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">{t.auction.saleInspection}</dt>
                <dd className="font-medium mt-0.5">{sale.inspection_note}</dd>
              </div>
            )}
          </dl>
          <p className="text-xs text-[var(--muted)]">{t.auction.closesInOrder}</p>
        </Card>

        {/* The countdown is the point of the page. */}
        <Card className="p-5 space-y-2 lg:sticky lg:top-4">
          <div className="flex items-center gap-2">
            <Icon name="gavel" size={18} className="text-[var(--primary)]" />
            <span className="text-sm font-semibold">
              {open ? (sale.status === "live" ? t.auction.saleOpen : t.auction.upcomingSale) : t.auction.saleClosed}
            </span>
          </div>
          {open ? (
            <>
              <div className="text-xs text-[var(--muted)]">
                {sale.status === "scheduled" ? t.auction.saleStartsIn : t.auction.saleEndsIn}
              </div>
              <Countdown
                to={counting}
                serverNow={sale.server_time}
                initialSecondsLeft={
                  sale.status === "scheduled" ? sale.seconds_until_start : sale.seconds_until_end
                }
                className="text-2xl font-bold"
              />
              <div className="text-xs text-[var(--muted)]">{fmtDateTime(counting, locale)}</div>
            </>
          ) : (
            <div className="text-sm text-[var(--muted)]">{fmtDateTime(sale.ends_at, locale)}</div>
          )}
          {sale.lot_count != null && (
            <div className="pt-2 border-t border-[var(--border)] text-sm font-medium">
              {t.auction.saleLots(sale.lot_count)}
            </div>
          )}
        </Card>
      </div>

      <h2 className="text-lg font-bold mb-3">{t.auction.saleCatalogue}</h2>
      {lots.data.length === 0 ? (
        <Card className="p-10 text-center text-sm text-[var(--muted)]">{t.auction.nothingFound}</Card>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 sm:gap-4">
          {lots.data.map((a) => (
            <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import { abs } from "@/lib/site";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { AuctionCard } from "@/components/AuctionCard";
import { Card, Empty, Icon } from "@/components/ui";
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
      <PageHeader title={sale.title} />
      {!user && <GuestBar next={`/auctions/sales/${sale.slug}`} reason="bid" />}

      {/* As in the app: the countdown card leads (it's the point of the page),
          then the description. Side by side on a laptop. */}
      <div className="mb-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <Card className="space-y-2 p-4 lg:sticky lg:top-4 lg:order-last">
          <div className="flex items-center gap-2">
            <Icon name="gavel" size={18} className="text-[var(--primary)]" />
            <span className="text-[15px] font-extrabold">
              {open ? (sale.status === "live" ? t.auction.saleOpen : t.auction.upcomingSale) : t.auction.saleClosed}
            </span>
          </div>
          {open && (
            <div>
              <div className="text-[13px] text-[var(--muted)]">
                {sale.status === "scheduled" ? t.auction.saleStartsIn : t.auction.saleEndsIn}
              </div>
              <Countdown
                to={counting}
                serverNow={sale.server_time}
                initialSecondsLeft={sale.status === "scheduled" ? sale.seconds_until_start : sale.seconds_until_end}
                className="text-[28px] font-extrabold leading-tight"
              />
            </div>
          )}
          <div className="text-[13px] text-[var(--muted)]">
            <div>{fmtDateTime(open ? counting : sale.ends_at, locale)}</div>
            {sale.location && <div>{sale.location}</div>}
          </div>
          {sale.lot_count != null && (
            <div className="text-[13px] font-bold text-[var(--primary)]">{t.auction.saleLots(sale.lot_count)}</div>
          )}
        </Card>

        {sale.description && (
          <Card className="space-y-2 p-4">
            <p className="whitespace-pre-wrap text-sm text-[var(--muted)]">{sale.description}</p>
            {sale.inspection_note && (
              <div>
                <div className="text-sm font-bold">{t.auction.saleInspection}</div>
                <p className="mt-0.5 text-sm text-[var(--muted)]">{sale.inspection_note}</p>
              </div>
            )}
            <p className="text-[13px] text-[var(--muted)]">{t.auction.closesInOrder}</p>
          </Card>
        )}
      </div>

      <h2 className="mb-3 text-base font-bold">{t.auction.saleCatalogue}</h2>
      {lots.data.length === 0 ? (
        <Empty icon="gavel" title={t.auction.nothingFound} />
      ) : (
        <div className="grid grid-cols-2 gap-3 min-[600px]:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
          {lots.data.map((a) => (
            <AuctionCard key={a.id} auction={a} href={`/auctions/${a.id}`} />
          ))}
        </div>
      )}
    </div>
  );
}

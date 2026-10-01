import Link from "next/link";
import { Countdown } from "@/components/Countdown";
import { Icon } from "@/components/ui";
import type { Dict } from "@/lib/i18n";
import type { AuctionEvent } from "@/lib/api-types";

/**
 * A dated sale in the catalogue header, as in the app (_SaleCard): the gavel
 * and "Open sale" / "Upcoming sale", the title and place, then the countdown
 * with the lot count beside it. When the card is wide (a laptop, one sale per
 * row) it becomes a strip: the sale on the left, a big countdown and the lots
 * link on the right.
 */
export function SaleCard({ sale, t, locale }: { sale: AuctionEvent; t: Dict; locale: string }) {
  const scheduled = sale.status === "scheduled";
  const label = sale.status === "live" ? t.auction.saleOpen : t.auction.upcomingSale;
  return (
    <Link
      href={`/auctions/sales/${sale.slug}`}
      className="card group block overflow-hidden @container transition-transform duration-150 active:scale-[0.97]"
    >
      <div className="flex flex-col gap-1 p-4 @min-[560px]:flex-row @min-[560px]:items-center @min-[560px]:gap-5 @min-[560px]:bg-[linear-gradient(90deg,var(--primary-soft),transparent_55%)] @min-[560px]:px-5">
        <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[var(--card)] text-[var(--primary)] shadow-[var(--shadow-card)] @min-[560px]:grid">
          <Icon name="gavel" size={24} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[var(--primary)]">
            <Icon name="gavel" size={16} className="@min-[560px]:hidden" />
            <span className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-[0.4px]">
              {label.toLocaleUpperCase(locale)}
            </span>
            <Icon name="chevronForward" size={18} className="text-[var(--muted-soft)] @min-[560px]:hidden" />
          </div>
          <div className="mt-1 line-clamp-2 text-base font-extrabold @min-[560px]:line-clamp-1 @min-[560px]:text-lg">{sale.title}</div>
          {sale.location && (
            <div className="mt-1 flex items-center gap-1 text-[13px] text-[var(--muted)]">
              <Icon name="pin" size={14} className="shrink-0" />
              <span className="truncate">{sale.location}</span>
            </div>
          )}
        </div>
        <div className="mt-1 flex items-end gap-2 @min-[560px]:mt-0 @min-[560px]:flex-col @min-[560px]:items-end @min-[560px]:gap-0.5 @min-[560px]:text-right">
          <div className="min-w-0 flex-1 @min-[560px]:flex-none">
            <div className="text-xs text-[var(--muted)]">{scheduled ? t.auction.saleStartsIn : t.auction.saleEndsIn}</div>
            <Countdown
              to={scheduled ? sale.starts_at : sale.ends_at}
              serverNow={sale.server_time}
              initialSecondsLeft={scheduled ? sale.seconds_until_start : sale.seconds_until_end}
              className="text-lg font-extrabold tabular-nums @min-[560px]:text-2xl"
            />
          </div>
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-[var(--primary)]">
            {sale.lot_count != null && <span>{t.auction.saleLots(sale.lot_count)}</span>}
            <span className="hidden items-center gap-0.5 group-hover:underline @min-[560px]:inline-flex">
              {sale.lot_count != null && <span className="text-[var(--muted-soft)]">·</span>}
              {t.auction.viewLots}
              <Icon name="chevronForward" size={14} />
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

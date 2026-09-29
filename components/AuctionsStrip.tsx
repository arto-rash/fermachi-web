import Link from "next/link";
import { Chevron, Icon } from "@/components/ui";
import { getT } from "@/lib/locale";
import { listAuctions } from "@/lib/services";

/**
 * The one-line doorway to the auctions from the home marketplace: how many
 * lots are live right now, and a tap to see them. Best-effort: if the count
 * cannot be fetched the strip still renders, just without the number.
 */
export async function AuctionsStrip() {
  const t = await getT();
  const total = await listAuctions({ status: "live", per_page: 1 })
    .then((r) => r.meta.total)
    .catch(() => null);

  return (
    // The strip sits in whatever column its host gives it, which on the
    // marketplace is narrow even on a wide screen. Sizing off the viewport put
    // the button next to the text in a 290px column and squeezed the subtitle
    // into a four-line sliver, so the card measures itself instead.
    <Link href="/auctions" className="block press @container">
      <div className="h-full rounded-3xl border border-[var(--border)] bg-white p-4 sm:p-5 flex items-center gap-3 @md:gap-4">
        <span className="flex h-11 w-11 @md:h-12 @md:w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name="gavel" size={24} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-base @md:text-lg font-extrabold truncate">{t.auction.title}</span>
          <span className="block text-sm text-[var(--muted)] line-clamp-2">
            {total != null && total > 0 ? t.auction.liveCount(total) : t.auction.subtitle}
          </span>
        </span>
        {/* `.btn` is unlayered CSS and would beat `hidden`, so the wrapper toggles. */}
        <span className="hidden @md:inline-flex shrink-0">
          <span className="btn btn-outline btn-sm">{t.auction.browse}</span>
        </span>
        <Chevron dir="right" size={18} className="@md:hidden shrink-0" />
      </div>
    </Link>
  );
}

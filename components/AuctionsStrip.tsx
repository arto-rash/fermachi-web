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
    <Link href="/auctions" className="block press">
      <div className="rounded-3xl border border-[var(--border)] bg-white p-4 sm:p-5 flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#eaf2e6] text-[var(--primary)]">
          <Icon name="gavel" size={26} />
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-lg font-extrabold">{t.auction.title}</span>
          <span className="block text-sm text-[var(--muted)]">
            {total != null && total > 0 ? t.auction.liveCount(total) : t.auction.subtitle}
          </span>
        </span>
        <span className="hidden sm:inline-flex btn btn-outline btn-sm">{t.auction.browse}</span>
        <Chevron dir="right" size={18} className="sm:hidden" />
      </div>
    </Link>
  );
}

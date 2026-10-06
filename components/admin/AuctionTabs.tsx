import { SegmentedPills } from "@/components/ui";
import type { Dict } from "@/lib/i18n";

/** Lots (each run) or sales (the dated catalogues they belong to). */
export function AuctionTabs({ t, active }: { t: Dict; active: "lots" | "sales" }) {
  return (
    <SegmentedPills
      className="mb-4 max-w-sm"
      value={active}
      options={[
        { value: "lots", label: t.admin.sales.lots, href: "/admin/auctions" },
        { value: "sales", label: t.auction.sales, href: "/admin/auctions/sales" },
      ]}
    />
  );
}

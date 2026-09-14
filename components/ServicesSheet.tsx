"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/components/LocaleProvider";
import { Chevron, Icon, type IconName } from "@/components/ui";

/**
 * The web twin of the app's "+" sheet: the same seven services in the same
 * order, so the two clients teach one mental model. This is also the only
 * place farms and equipment are reachable from the phone layout, which is why
 * the "+" has to open something rather than jump straight to the order form.
 */
type Row = { key: string; label: string; icon: IconName; href: string };

export function ServicesSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();

  // Close on ESC, and don't let the page scroll behind the sheet.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const rows: Row[] = [
    { key: "order", label: t.home.placeAnOrder, icon: "cart", href: "/farmer/book" },
    { key: "request", label: t.request.tabRequest, icon: "megaphone", href: "/farmer/book?request=1" },
    { key: "listing", label: t.nav.myListings, icon: "tag", href: "/farmer/listings" },
    { key: "auctions", label: t.auction.title, icon: "gavel", href: "/auctions" },
    { key: "weather", label: t.weather.title, icon: "sun", href: "/weather" },
    { key: "myAuctions", label: t.auction.mine, icon: "coins", href: "/farmer/auctions" },
    { key: "ai", label: t.ai.title, icon: "seedling", href: "/ai?new=1" },
    { key: "farms", label: t.nav.myFarms, icon: "map", href: "/farmer/farms" },
    { key: "equipment", label: t.nav.myEquipment, icon: "wrench", href: "/farmer/equipment" },
    { key: "support", label: t.support.title, icon: "chat", href: "/support" },
  ];

  return (
    <div className="lg:hidden fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={t.home.services}>
      <button
        type="button"
        aria-label={t.common.cancel}
        onClick={onClose}
        className="absolute inset-0 bg-black/35 animate-fade"
      />
      <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-[var(--background)] px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl animate-sheet">
        <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-[var(--border)]" />
        <div className="text-lg font-extrabold mb-1">{t.home.services}</div>
        <ul>
          {rows.map((row, i) => (
            <li key={row.key}>
              <Link
                href={row.href}
                onClick={onClose}
                className={`flex items-center gap-3 py-2.5 ${i === 0 ? "" : "border-t border-[var(--border)]"}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#eaf2e6] text-[var(--primary)]">
                  <Icon name={row.icon} size={21} />
                </span>
                <span className="flex-1 font-semibold">{row.label}</span>
                <Chevron dir="right" size={16} className="text-[var(--muted)]" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

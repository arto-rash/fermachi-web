"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon, type IconName } from "@/components/ui";

/**
 * The web twin of the app's "+" sheet: the same seven services in the same
 * order, so the two clients teach one mental model. This is also the only
 * place farms and equipment are reachable from the phone layout, which is why
 * the "+" has to open something rather than jump straight to the order form.
 */
type Row = { key: string; label: string; icon: IconName; href: string };

export function ServicesSheet({
  open,
  onClose,
  tractor,
}: {
  open: boolean;
  onClose: () => void;
  /** Tractor rows by account type; they sit after the three "create" rows. */
  tractor?: { order: boolean; jobs: boolean; invites: boolean };
}) {
  const t = useT();

  // Close on ESC, and don't let the page scroll behind the sheet.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  // The app's rows, in its order (widgets/services_sheet.dart).
  const rows: Row[] = [
    { key: "order", label: t.home.placeAnOrder, icon: "cart", href: "/book" },
    { key: "request", label: t.request.tabRequest, icon: "megaphone", href: "/book?request=1" },
    { key: "listing", label: t.home.postListing, icon: "tag", href: "/listings?new=1" },
    ...(tractor?.order ? [{ key: "tractorOrder", label: t.tractorJob.orderTitle, icon: "tractor" as const, href: "/tractor/new" }] : []),
    ...(tractor?.jobs ? [{ key: "tractorJobs", label: t.tractorJob.nearbyTitle, icon: "navigate" as const, href: "/tractor/jobs" }] : []),
    ...(tractor?.jobs ? [{ key: "tractorPlanning", label: t.planning.title, icon: "chart" as const, href: "/tractor/planning" }] : []),
    ...(tractor?.invites ? [{ key: "tractorInvites", label: t.tractorJob.invitesTitle, icon: "send" as const, href: "/tractor/invites" }] : []),
    // HƏRRAC (disabled): { key: "auctions", label: t.auction.title, icon: "gavel", href: "/auctions" },
    { key: "weather", label: t.weather.title, icon: "partlySunny", href: "/weather" },
    { key: "news", label: t.nav.news, icon: "news", href: "/blog" },
    // HƏRRAC (disabled): { key: "myAuctions", label: t.auction.mine, icon: "ribbon", href: "/auctions/mine" },
    { key: "ai", label: t.ai.title, icon: "sparkles", href: "/ai?new=1" },
    { key: "farms", label: t.nav.myFarms, icon: "map", href: "/farms" },
    { key: "equipment", label: t.nav.myEquipment, icon: "wrench", href: "/equipment" },
    { key: "support", label: t.support.title, icon: "chat", href: "/support" },
  ];

  return (
    <div className="lg:hidden fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={t.home.services}>
      <button type="button" aria-label={t.common.cancel} onClick={onClose} className="absolute inset-0 animate-fade bg-[var(--scrim)]" />
      <div className="animate-sheet absolute inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-[28px] bg-[var(--card)] px-4 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 min-[600px]:left-20">
        <span className="mx-auto mb-3 block h-1 w-9 rounded-full bg-[var(--border)]" />
        <div className="mb-2 text-[22px] font-extrabold">{t.home.services}</div>
        <ul>
          {rows.map((row, i) => (
            <li key={row.key}>
              <Link
                href={row.href}
                onClick={onClose}
                className={`flex items-center gap-3 py-[11px] active:opacity-60 ${i === 0 ? "" : "border-t border-[var(--border-soft)]"}`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[var(--primary-soft)] text-[var(--primary)]">
                  <Icon name={row.icon} filled size={21} />
                </span>
                <span className="flex-1 text-base font-semibold">{row.label}</span>
                <Icon name="chevronForward" size={18} className="text-[var(--muted-soft)]" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

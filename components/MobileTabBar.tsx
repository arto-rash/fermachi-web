"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { ServicesSheet } from "@/components/ServicesSheet";

/**
 * The phone-sized navigation, built to match the Expo app's tab bar 1:1:
 * five slots, outline icons, 11px semibold labels, active in brand green, and
 * for members the raised "+" in the middle. Most traffic is on a phone in a
 * browser (the app isn't shipped yet), so this is the primary navigation, not
 * a fallback — the desktop rail is what's secondary here.
 */
type Tab = {
  href: string;
  label: string;
  icon: string;
  /** Also mark active for these prefixes. */
  match?: string[];
  exact?: boolean;
};

// Outline paths mirroring the app's Ionicons set.
const HOME = "M3 11.2 12 4l9 7.2M5.6 9.8V19a1 1 0 0 0 1 1h3.2v-4.6h4.4V20h3.2a1 1 0 0 0 1-1V9.8";
const STOREFRONT =
  "M4 9.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9.5M3 9.5 4.8 5h14.4L21 9.5a2.6 2.6 0 0 1-4.5 1.7 2.6 2.6 0 0 1-4.5 0 2.6 2.6 0 0 1-4.5 0A2.6 2.6 0 0 1 3 9.5zM9.8 20v-5.2h4.4V20";
const RECEIPT =
  "M6 3.5h12v17l-2.4-1.6-2.4 1.6-2.4-1.6L8.4 20.5 6 20.5zM9.2 8h5.6M9.2 12h5.6";
const PERSON =
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11.6a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8zM6.4 18.6a6 6 0 0 1 11.2 0";
const SPARKLE =
  "M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z";
const LOGIN = "M15 3h3.5a1.5 1.5 0 0 1 1.5 1.5v15a1.5 1.5 0 0 1-1.5 1.5H15M10 16l4-4-4-4M14 12H4";
const PERSON_ADD =
  "M10 11.5a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM3 20a7 7 0 0 1 12.2-4.7M17.5 15v5M20 17.5h-5";
const CHART = "M4 4v16h16M8 16v-5M12.5 16V8M17 16v-3";
// Price tag, matching the app's "Elanlarım" tab.
const TAG = "M3.6 3.6h7.2l9.6 9.6-7.2 7.2-9.6-9.6V3.6zM7.7 7.7h.01";
// Auction gavel, matching the sidebar and the services sheet.
const GAVEL = "M13.5 3.5 20.5 10.5 17.5 13.5 10.5 6.5zM12 8l-8.5 8.5 3 3L15 11M3.5 21h10";

function Ico({ d, active }: { d: string; active: boolean }) {
  return (
    <svg
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? 2 : 1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export function MobileTabBar({
  isGuest,
  isAdmin = false,
  registerHref,
}: {
  isGuest: boolean;
  /** Admins never place orders, so they get their own tabs and no "+". */
  isAdmin?: boolean;
  registerHref: string;
}) {
  const t = useT();
  const pathname = usePathname() || "/";
  // The "+" opens the services sheet, exactly as it does in the app — it is
  // also the only route to farms/equipment from the phone layout.
  const [sheetOpen, setSheetOpen] = useState(false);

  const tabs: Tab[] = isGuest
    ? [
        { href: "/marketplace", label: t.nav.discover, icon: STOREFRONT, match: ["/marketplace"] },
        { href: "/auctions", label: t.nav.auctions, icon: GAVEL, match: ["/auctions"] },
        { href: "/ai", label: t.ai.navLabel, icon: SPARKLE, match: ["/ai"] },
        { href: registerHref, label: t.login.register, icon: PERSON_ADD, match: ["/register"] },
        { href: "/login", label: t.login.signIn, icon: LOGIN, match: ["/login"] },
      ]
    : isAdmin
      ? [
          { href: "/admin", label: t.nav.overview, icon: HOME, exact: true },
          { href: "/admin/stats", label: t.nav.stats, icon: CHART, match: ["/admin/stats"] },
          { href: "/marketplace", label: t.nav.discover, icon: STOREFRONT, match: ["/marketplace"] },
          { href: "/profile", label: t.nav.profile, icon: PERSON, match: ["/profile"] },
        ]
      : [
        // The app's bar, slot for slot: Home (the marketplace), my listings,
        // the "+" sheet, my orders, profile.
        { href: "/farmer", label: t.nav.dashboard, icon: HOME, exact: true },
        { href: "/farmer/listings", label: t.nav.myListings, icon: TAG, match: ["/farmer/listings"] },
        // Slot 3 is the raised "+" (rendered separately below).
        { href: "/farmer/bookings", label: t.nav.myOrders, icon: RECEIPT, match: ["/farmer/bookings"] },
        { href: "/profile", label: t.nav.profile, icon: PERSON, match: ["/profile"] },
      ];

  const isActive = (tab: Tab) =>
    tab.exact ? pathname === tab.href : (tab.match ?? [tab.href]).some((m) => pathname.startsWith(m));

  const item = (tab: Tab) => {
    const active = isActive(tab);
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 py-1.5 transition-colors ${
          active ? "text-[var(--primary)]" : "text-[var(--muted)]"
        }`}
      >
        <Ico d={tab.icon} active={active} />
        <span className="text-[11px] font-semibold leading-none truncate max-w-full px-0.5">{tab.label}</span>
      </Link>
    );
  };

  return (
    <>
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-stretch border-t border-[var(--border)] bg-white"
      style={{ height: 58, paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* The raised "+" means "create" and belongs to members only: a visitor
          has nothing to create yet, and an admin never places orders. */}
      {isGuest || isAdmin ? (
        tabs.map(item)
      ) : (
        <>
          {item(tabs[0])}
          {item(tabs[1])}
          <button
            type="button"
            onClick={() => setSheetOpen((v) => !v)}
            aria-label={t.home.services}
            aria-expanded={sheetOpen}
            className="flex flex-1 min-w-0 flex-col items-center justify-center"
          >
            <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[var(--primary)] text-white shadow-lg transition-transform duration-200"
              style={{ transform: sheetOpen ? "rotate(45deg)" : undefined }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
          </button>
          {item(tabs[2])}
          {item(tabs[3])}
        </>
      )}
    </nav>
    <ServicesSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}

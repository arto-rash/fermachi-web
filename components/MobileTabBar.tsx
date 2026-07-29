"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useT } from "@/components/LocaleProvider";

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

export function MobileTabBar({ isGuest, registerHref }: { isGuest: boolean; registerHref: string }) {
  const t = useT();
  const pathname = usePathname() || "/";

  const tabs: Tab[] = isGuest
    ? [
        { href: "/marketplace", label: t.nav.discover, icon: STOREFRONT, match: ["/marketplace"] },
        { href: "/ai", label: t.ai.navLabel, icon: SPARKLE, match: ["/ai"] },
        { href: "/login", label: t.login.signIn, icon: LOGIN, match: ["/login", "/register"] },
      ]
    : [
        { href: "/farmer", label: t.nav.dashboard, icon: HOME, exact: true },
        { href: "/marketplace", label: t.nav.discover, icon: STOREFRONT, match: ["/marketplace"] },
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
    <nav
      className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-stretch border-t border-[var(--border)] bg-white"
      style={{ height: 58, paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {isGuest ? (
        <>
          {item(tabs[0])}
          {item(tabs[1])}
          {/* The one action a visitor is here to take, in the app's raised
              centre slot. */}
          <Link
            href={registerHref}
            className="flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 py-1.5 text-[var(--primary)]"
          >
            <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[var(--primary)] text-white shadow-lg">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
            <span className="text-[11px] font-semibold leading-none truncate max-w-full px-0.5">
              {t.login.register}
            </span>
          </Link>
          {item(tabs[2])}
        </>
      ) : (
        <>
          {item(tabs[0])}
          {item(tabs[1])}
          <Link
            href="/farmer/book"
            aria-label={t.nav.placeOrder}
            className="flex flex-1 min-w-0 flex-col items-center justify-center"
          >
            <span className="-mt-5 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white bg-[var(--primary)] text-white shadow-lg">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </span>
          </Link>
          {item(tabs[2])}
          {item(tabs[3])}
        </>
      )}
    </nav>
  );
}

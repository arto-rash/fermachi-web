"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useT } from "@/components/LocaleProvider";
import { usePageTitle, useTopBarExtra } from "@/components/PageTitle";
import { Icon } from "@/components/ui";
import type { Dict } from "@/lib/i18n";

/**
 * The app bar: the screen's title on the background colour, no border.
 * - Tab screens: title on the left, then the page's extra (the weather chip
 *   on Əsas), WhatsApp (Əsas only) and the bell on the right, each a 48px
 *   target. Same as the app.
 * - Other screens: a back arrow before the title.
 * - Detail screens (an id in the path): back arrow and a centred title.
 */
type RouteInfo = { title: (t: Dict) => string; tab?: boolean };

const ROUTES: Record<string, RouteInfo> = {
  "/": { title: (t) => t.nav.dashboard, tab: true },
  // MARKET (disabled): "/bazar", "/listings" (tabs).
  "/bookings": { title: (t) => t.nav.myWork, tab: true },
  "/profile": { title: (t) => t.nav.profile, tab: true },
  "/admin": { title: (t) => t.nav.overview, tab: true },
  "/admin/stats": { title: (t) => t.nav.stats, tab: true },
  // HƏRRAC (disabled): "/auctions": { title: (t) => t.nav.auctions },
  // HƏRRAC (disabled): "/auctions/mine": { title: (t) => t.nav.myAuctions },
  "/farms": { title: (t) => t.nav.myFarms },
  "/equipment": { title: (t) => t.nav.myTractors },
  // MARKET (disabled): "/requests", "/book".
  "/tractor/new": { title: (t) => t.simple.callTractor },
  "/messages": { title: (t) => t.nav.messages, tab: true },
  "/notifications": { title: (t) => t.nav.notifications },
  "/blog": { title: (t) => t.nav.news },
  "/weather": { title: (t) => t.weather.title },
  "/ai": { title: (t) => t.nav.ai },
  "/support": { title: (t) => t.nav.support },
  "/admin/users": { title: (t) => t.nav.users },
  "/admin/bookings": { title: (t) => t.nav.bookings },
  "/admin/payments": { title: (t) => t.nav.payments },
  "/admin/support": { title: (t) => t.nav.support },
  "/admin/conversations": { title: (t) => t.nav.conversations },
  "/admin/legal": { title: (t) => t.nav.legal },
  "/admin/banners": { title: (t) => t.nav.banners },
  "/admin/settings": { title: (t) => t.nav.settings },
  // HƏRRAC (disabled): "/admin/auctions": { title: (t) => t.nav.adminAuctions },
};

/** True once the main scroller has scrolled past `px`. */
function useScrolledPast(px: number) {
  const [past, setPast] = useState(false);
  const path = usePathname();
  useEffect(() => {
    const main = document.querySelector("main");
    if (!main) return;
    const on = () => setPast(main.scrollTop > px);
    on();
    main.addEventListener("scroll", on, { passive: true });
    return () => main.removeEventListener("scroll", on);
  }, [px, path]);
  return past;
}

/** Where the back arrow goes when there's no in-app history (a shared link). */
function parentOf(path: string, home: string) {
  const up = path.replace(/\/[^/]+$/, "");
  return up && up !== path ? up : home;
}

export function TopBar({
  home,
  tabRoots,
  whatsapp,
  actions,
  desktopActions,
}: {
  /** The signed-in home (the back arrow's last resort). */
  home: string;
  /** Routes that are tabs for this user: no back arrow, actions shown. */
  tabRoots: string[];
  /** WhatsApp button, shown on Əsas only (as in the app). */
  whatsapp?: ReactNode;
  /** Messages + bell, on tab screens. */
  actions?: ReactNode;
  /** Laptop-only extras (assistant, language, account). */
  desktopActions?: ReactNode;
}) {
  const t = useT();
  const router = useRouter();
  const path = usePathname() || "/";
  const pageTitle = usePageTitle();
  const extra = useTopBarExtra();
  const route = ROUTES[path];
  const isTab = tabRoots.includes(path);
  const isDetail = !route;
  const title = pageTitle ?? route?.title(t) ?? "";
  // Any page that opens on a PhotoHeader gets a bar floating over the photo
  // on phones (CSS: .app-col:has(.photo-header) > .top-bar). It turns solid
  // once the photo has scrolled away; Əsas shows the brand word over it.
  const solid = useScrolledPast(220);
  const isHome = path === "/";

  const back = () => {
    if (window.history.length > 1) router.back();
    else router.push(parentOf(path, home));
  };

  return (
    <header
      data-solid={solid ? "" : undefined}
      className={`top-bar h-14 shrink-0 bg-[var(--background)] sticky top-0 z-20 flex items-center gap-1 pl-1 pr-1 min-[600px]:pl-3 lg:px-6 lg:border-b lg:border-[var(--border)]`}
    >
      {!isTab && (
        <button
          type="button"
          onClick={back}
          aria-label={t.common.back}
          className="tb-back grid h-12 w-12 shrink-0 place-items-center rounded-full text-[var(--foreground)] hover:bg-[var(--border-soft)]"
        >
          <Icon name="back" size={24} />
        </button>
      )}
      <h1
        className={`min-w-0 flex-1 truncate text-[17px] font-bold lg:text-xl ${isTab ? "pl-3 lg:pl-0" : ""} ${
          ""
        }`}
      >
        {isHome && !solid ? (
          <>
            <span className="tb-brand display hidden text-[24px]">{t.brand.name.toLowerCase()}</span>
            <span className="tb-title">{title}</span>
          </>
        ) : (
          <span className="tb-title">{title}</span>
        )}
      </h1>
      <div className="flex shrink-0 items-center">
        {extra}
        {/* WhatsApp support sits on Əsas, as in the app; Dəstək and Profil reach it elsewhere. */}
        {isHome && whatsapp}
        {/* A detail screen keeps the bar to back + title, as in the app; on a
            laptop the inbox stays reachable everywhere. */}
        {/* Title left, the bell on the right on every screen, as in the app. */}
        <span className="contents">{actions}</span>
        {desktopActions && <span className="hidden lg:flex items-center gap-2 pl-2">{desktopActions}</span>}
      </div>
    </header>
  );
}

/** An icon with a red count bubble ("9+" past nine), on a 48px target. */
export function HeaderIconLink({
  href,
  icon,
  count,
  label,
}: {
  href: string;
  icon: "chat" | "bell";
  count: number;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-label={count > 0 ? `${label}, ${count}` : label}
      title={label}
      className="relative grid h-12 w-12 place-items-center rounded-full text-[var(--foreground)] hover:bg-[var(--border-soft)]"
    >
      <Icon name={icon} size={icon === "chat" ? 23 : 24} />
      <CountBadge count={count} />
    </Link>
  );
}

export function CountBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute right-1.5 top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[11px] font-semibold leading-none text-[var(--card)]">
      {count > 9 ? "9+" : count}
    </span>
  );
}

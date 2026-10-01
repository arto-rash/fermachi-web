"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { ServicesSheet } from "@/components/ServicesSheet";
import { Icon, type IconName } from "@/components/ui";

/**
 * The app's navigation by width (lib/app/shell.dart):
 * - under 600px, the bottom tab bar with the raised green "+";
 * - 600–1023px, a navigation rail with the "+" on top;
 * - from 1024px the sidebar (AppShell) takes over.
 * Members get Home, Listings, "+", Orders, Profile. A visitor has nothing to
 * create and an admin never places orders, so neither gets the "+".
 */
type Tab = { href: string; label: string; icon: IconName; match?: string[]; exact?: boolean };

function useTabs(isGuest: boolean, isAdmin: boolean, registerHref: string): Tab[] {
  const t = useT();
  if (isGuest) {
    return [
      { href: "/", label: t.nav.dashboard, icon: "home", exact: true, match: ["/marketplace"] },
      { href: "/auctions", label: t.nav.auctions, icon: "gavel", match: ["/auctions"] },
      { href: "/ai", label: t.ai.navLabel, icon: "sparkles", match: ["/ai"] },
      { href: registerHref, label: t.login.register, icon: "register", match: ["/register"] },
      { href: "/login", label: t.login.signIn, icon: "login", match: ["/login"] },
    ];
  }
  if (isAdmin) {
    return [
      { href: "/admin", label: t.nav.overview, icon: "home", exact: true },
      { href: "/admin/stats", label: t.nav.stats, icon: "chart", match: ["/admin/stats"] },
      { href: "/?browse=1", label: t.nav.discover, icon: "store", match: ["/marketplace"] },
      { href: "/profile", label: t.nav.profile, icon: "profile", match: ["/profile"] },
    ];
  }
  return [
    { href: "/", label: t.nav.dashboard, icon: "home", exact: true, match: ["/marketplace"] },
    { href: "/listings", label: t.nav.myListings, icon: "tags", match: ["/listings"] },
    { href: "/bookings", label: t.nav.myOrders, icon: "receipt", match: ["/bookings"] },
    { href: "/profile", label: t.nav.profile, icon: "profile", match: ["/profile"] },
  ];
}

function useIsActive() {
  const pathname = usePathname() || "/";
  return (tab: Tab) =>
    tab.exact ? pathname === tab.href : (tab.match ?? [tab.href]).some((m) => pathname.startsWith(m));
}

/** The green "+": raised out of the tab bar, flat at the top of the rail. */
function CreateButton({ open, onToggle, raised }: { open: boolean; onToggle: () => void; raised: boolean }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={t.home.services}
      aria-expanded={open}
      className={raised ? "flex flex-1 min-w-0 justify-center" : "grid place-items-center"}
    >
      <span
        className={`flex h-[58px] w-[58px] items-center justify-center rounded-full border-4 border-[var(--card)] bg-[var(--primary)] text-[var(--primary-foreground)] transition-transform duration-200 active:scale-[0.92] ${
          raised ? "-mt-5" : ""
        }`}
        style={{ boxShadow: "var(--shadow-primary)", transform: open ? "rotate(45deg)" : undefined }}
      >
        <Icon name="plus" size={32} />
      </span>
    </button>
  );
}

export function MobileTabBar({
  isGuest,
  isAdmin = false,
  registerHref,
}: {
  isGuest: boolean;
  isAdmin?: boolean;
  registerHref: string;
}) {
  const tabs = useTabs(isGuest, isAdmin, registerHref);
  const isActive = useIsActive();
  const [sheetOpen, setSheetOpen] = useState(false);
  const withCreate = !isGuest && !isAdmin;

  const item = (tab: Tab) => {
    const active = isActive(tab);
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 min-w-0 flex-col items-center pt-[7px] pb-1 active:opacity-70 ${
          active ? "text-[var(--primary)]" : "text-[var(--muted)]"
        }`}
      >
        <Icon name={tab.icon} size={24} />
        <span className="mt-0.5 max-w-full truncate px-0.5 text-[11px] font-semibold leading-[1.2]">{tab.label}</span>
      </Link>
    );
  };

  const rail = (tab: Tab) => {
    const active = isActive(tab);
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={`flex w-full flex-col items-center gap-1 py-1 ${active ? "text-[var(--primary)]" : "text-[var(--muted)]"}`}
      >
        <span
          className={`flex h-8 w-14 items-center justify-center rounded-full transition-colors ${
            active ? "bg-[var(--primary-soft)]" : "hover:bg-[var(--border-soft)]"
          }`}
        >
          <Icon name={tab.icon} size={24} />
        </span>
        <span className={`max-w-full truncate px-1 text-xs ${active ? "font-bold" : "font-semibold"}`}>{tab.label}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        className="tab-bar min-[600px]:hidden fixed bottom-0 inset-x-0 z-30 flex items-start border-t-[0.5px] border-[var(--border)] bg-[var(--card)]"
        style={{ height: "calc(52px + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {withCreate ? (
          <>
            {item(tabs[0])}
            {item(tabs[1])}
            <CreateButton raised open={sheetOpen} onToggle={() => setSheetOpen((v) => !v)} />
            {item(tabs[2])}
            {item(tabs[3])}
          </>
        ) : (
          tabs.map(item)
        )}
      </nav>
      <nav className="order-first hidden min-[600px]:flex lg:hidden w-20 shrink-0 flex-col items-center gap-3 border-r border-[var(--border)] bg-[var(--card)] pt-2">
        {withCreate && (
          <div className="pt-2 pb-4">
            <CreateButton raised={false} open={sheetOpen} onToggle={() => setSheetOpen((v) => !v)} />
          </div>
        )}
        {tabs.map(rail)}
      </nav>
      <ServicesSheet open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </>
  );
}

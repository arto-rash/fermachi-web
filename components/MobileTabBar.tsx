"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { Sheet } from "@/components/Sheet";
import { Icon, type IconName } from "@/components/ui";
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";
import type { AdminInboxCounts } from "@/lib/api-types";

/**
 * The app's navigation by width (lib/app/shell.dart):
 * - under 600px, the bottom tab bar;
 * - 600–1023px, a navigation rail;
 * - from 1024px the sidebar (AppShell) takes over.
 * Members get Əsas, İşlərim, Köməkçi (the raised centre button), Mesajlar,
 * Profil. A visitor gets Əsas and the way in.
 * In the panel an admin gets the work queues, each with its count, plus
 * "Menyu" for the rest of the panel. Out of it they get a way back.
 */
type Tab = {
  href: string;
  label: string;
  icon: IconName;
  match?: string[];
  exact?: boolean;
  badge?: keyof AdminInboxCounts;
  /** A count of its own (unread messages). */
  count?: number;
  /** The raised round button in the middle of the bar (Köməkçi). */
  center?: boolean;
};

function useTabs(isGuest: boolean, isAdmin: boolean, inPanel: boolean, registerHref: string, unreadMessages = 0): Tab[] {
  const t = useT();
  if (isGuest) {
    return [
      { href: "/", label: t.nav.dashboard, icon: "home", exact: true },
      // MARKET (disabled): { href: "/bazar", label: t.nav.bazar, icon: "store", match: ["/bazar", "/marketplace"] },
      // HƏRRAC (disabled): { href: "/auctions", label: t.nav.auctions, icon: "gavel", match: ["/auctions"] },
      { href: registerHref, label: t.login.register, icon: "register", match: ["/register"] },
      { href: "/login", label: t.login.signIn, icon: "login", match: ["/login"] },
    ];
  }
  if (isAdmin && inPanel) {
    return [
      { href: "/admin", label: t.nav.inboxShort, icon: "home", exact: true, badge: "total" },
      // MARKET (disabled): the listings queue; tractor approvals take its place.
      { href: "/admin/approvals", label: t.nav.approvals, icon: "shield", match: ["/admin/approvals"], badge: "approvals_pending" },
      { href: "/admin/support", label: t.nav.support, icon: "help", match: ["/admin/support"], badge: "support_awaiting" },
      { href: "/admin/bookings", label: t.nav.adminBookings, icon: "receipt", match: ["/admin/bookings"] },
    ];
  }
  if (isAdmin) {
    return [
      // MARKET (disabled): the marketplace tabs (Bazar, my listings).
      { href: "/messages", label: t.nav.messages, icon: "chat", match: ["/messages"] },
      { href: "/profile", label: t.nav.profile, icon: "profile", match: ["/profile"] },
      { href: "/admin", label: t.nav.backToPanel, icon: "shield", exact: true, badge: "total" },
    ];
  }
  return [
    { href: "/", label: t.nav.dashboard, icon: "home", exact: true },
    { href: "/bookings", label: t.nav.myWork, icon: "receipt", match: ["/bookings", "/tractor"] },
    { href: "/ai", label: t.agent.tab, icon: "sparkles", match: ["/ai"], center: true },
    { href: "/messages", label: t.nav.messages, icon: "chat", match: ["/messages"], count: unreadMessages },
    { href: "/profile", label: t.nav.profile, icon: "profile", match: ["/profile"] },
  ];
}

function useIsActive() {
  const pathname = usePathname() || "/";
  return (tab: Tab) =>
    tab.exact ? pathname === tab.href : (tab.match ?? [tab.href]).some((m) => pathname.startsWith(m));
}

/** A tab icon with its red count, the same bubble as the header icons. */
function TabIcon({ icon, count }: { icon: IconName; count?: number }) {
  return (
    <span className="relative inline-flex">
      <Icon name={icon} size={24} />
      {!!count && count > 0 && (
        <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--danger)] px-1 text-[11px] font-semibold leading-none text-[var(--card)]">
          {count > 9 ? "9+" : count}
        </span>
      )}
    </span>
  );
}

/** The rest of the admin panel on a phone: the grouped nav and the switch. */
function AdminMenuSheet({ open, onClose, inbox }: { open: boolean; onClose: () => void; inbox: AdminInboxCounts | null }) {
  const t = useT();
  const pathname = usePathname() || "/";
  const label = (key: string) => {
    const v = (t.nav as unknown as Record<string, unknown>)[key];
    return typeof v === "string" ? v : key;
  };
  const row = (href: string, icon: IconName, text: string, count?: number, active = false) => (
    <Link
      key={href}
      href={href}
      onClick={onClose}
      className={`flex min-h-12 items-center gap-3 rounded-xl px-3 ${active ? "bg-[var(--primary-soft)] font-semibold" : "hover:bg-[var(--border-soft)]"}`}
    >
      <Icon name={icon} size={22} />
      <span className="flex-1">{text}</span>
      {!!count && count > 0 && <span className="badge badge-red tabular-nums">{count}</span>}
    </Link>
  );
  return (
    <Sheet open={open} onClose={onClose} title={t.nav.menu}>
      <div className="space-y-3">
        {ADMIN_NAV_GROUPS.map((g) => (
          <div key={g.key}>
            <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">{t.nav.groups[g.key]}</div>
            {g.items.map((i) =>
              row(
                i.href,
                i.icon,
                label(i.key),
                i.badge ? inbox?.[i.badge] : undefined,
                i.exact ? pathname === i.href : pathname.startsWith(i.href),
              ),
            )}
          </div>
        ))}
        <div className="border-t border-[var(--border)] pt-2">
          {/* MARKET (disabled): {row(ADMIN_MARKET_HREF, "store", t.nav.goMarket)} */}
          {row("/profile", "profile", t.nav.profile)}
        </div>
      </div>
    </Sheet>
  );
}

export function MobileTabBar({
  isGuest,
  isAdmin = false,
  inPanel = false,
  inbox = null,
  registerHref,
  unreadMessages = 0,
}: {
  isGuest: boolean;
  isAdmin?: boolean;
  /** An admin on a panel page (vs. browsing the marketplace). */
  inPanel?: boolean;
  /** Admin work counts for the tab badges. */
  inbox?: AdminInboxCounts | null;
  registerHref: string;
  /** Unread messages, on the Mesajlar tab. */
  unreadMessages?: number;
}) {
  const t = useT();
  const tabs = useTabs(isGuest, isAdmin, inPanel, registerHref, unreadMessages);
  const isActive = useIsActive();
  const [menuOpen, setMenuOpen] = useState(false);
  const withMenu = isAdmin && inPanel;
  const countOf = (tab: Tab) => tab.count ?? (tab.badge ? inbox?.[tab.badge] : undefined);

  const item = (tab: Tab) => {
    const active = isActive(tab);
    if (tab.center) {
      // Raised above the bar, always the same green: the one thing that is
      // never more than a tap away.
      return (
        <Link
          key={tab.href}
          href={tab.href}
          aria-current={active ? "page" : undefined}
          className="flex flex-1 min-w-0 flex-col items-center pb-1 active:opacity-80"
        >
          <span className="-mt-[22px] grid h-[54px] w-[54px] place-items-center rounded-full border-4 border-[var(--background)] bg-[var(--primary)] text-[var(--accent)] shadow-[0_4px_14px_rgba(20,24,14,0.18)]">
            <Icon name="sparkles" filled size={26} />
          </span>
          <span className="mt-0.5 max-w-full truncate px-0.5 text-[11px] font-extrabold leading-[1.2] text-[var(--foreground)]">{tab.label}</span>
        </Link>
      );
    }
    return (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={active ? "page" : undefined}
        className={`flex flex-1 min-w-0 flex-col items-center pt-[7px] pb-1 active:opacity-70 ${
          active ? "text-[var(--primary)]" : "text-[var(--muted)]"
        }`}
      >
        <TabIcon icon={tab.icon} count={countOf(tab)} />
        <span className={`mt-0.5 max-w-full truncate px-0.5 text-[11px] leading-[1.2] ${active ? "font-extrabold" : "font-semibold"}`}>{tab.label}</span>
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
          <TabIcon icon={tab.icon} count={countOf(tab)} />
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
        {tabs.map(item)}
        {withMenu && (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            className="flex flex-1 min-w-0 flex-col items-center pt-[7px] pb-1 text-[var(--muted)] active:opacity-70"
          >
            <Icon name="menu" size={24} />
            <span className="mt-0.5 max-w-full truncate px-0.5 text-[11px] font-semibold leading-[1.2]">{t.nav.menu}</span>
          </button>
        )}
      </nav>
      <nav className="order-first hidden min-[600px]:flex lg:hidden w-20 shrink-0 flex-col items-center gap-3 border-r border-[var(--border)] bg-[var(--card)] pt-2">
        <div className="h-2" />
        {tabs.map(rail)}
        {withMenu && (
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-expanded={menuOpen}
            className="flex w-full flex-col items-center gap-1 py-1 text-[var(--muted)]"
          >
            <span className="flex h-8 w-14 items-center justify-center rounded-full hover:bg-[var(--border-soft)]">
              <Icon name="menu" size={24} />
            </span>
            <span className="max-w-full truncate px-1 text-xs font-semibold">{t.nav.menu}</span>
          </button>
        )}
      </nav>
      {withMenu && <AdminMenuSheet open={menuOpen} onClose={() => setMenuOpen(false)} inbox={inbox} />}
    </>
  );
}

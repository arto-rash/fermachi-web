import Link from "next/link";
import React from "react";
import { Avatar } from "./ui";
import { NavLink } from "./NavLink";
import { LogoutButton } from "./LogoutButton";
import { LocaleToggle } from "./LocaleToggle";
import { NotificationsBell } from "./NotificationsBell";
import { MobileSidebar } from "./MobileSidebar";
import { RealtimeBridge } from "./RealtimeBridge";
import { getT } from "@/lib/locale";
import { getToken } from "@/lib/api";
import { listNotifications } from "@/lib/services";
import type { User } from "@/lib/api-types";

// A "section" is a UI area, not a user role. Every member uses the single,
// unified "member" marketplace section (which merges buying + selling);
// operator/admin are separate areas, gated by role.
export type Section = "member" | "operator" | "admin";

// Chat bubble – shared across every section's nav so messages are always reachable.
const MESSAGES_ICON = "M21 11.5a8.38 8.38 0 0 1-9 8.32L3 21l1.18-3.55A8.38 8.38 0 1 1 21 11.5z";

// Sparkle – the FermachiAI mark, reachable from every section.
const AI_ICON = "M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6zM18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z";

// Person – the profile/account section, reachable from every section.
const PROFILE_ICON = "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0";
const SUPPORT_ICON =
  "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5.6 5.6l3.2 3.2m6.4 6.4 3.2 3.2m0-12.8-3.2 3.2m-6.4 6.4-3.2 3.2";
const LEGAL_ICON =
  "M14 3v5h5M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5zM9 13h6M9 17h5";

type NavItem = { key: string; href: string; icon: string; exact?: boolean };

// The member section is ONE menu spanning both sides of the marketplace:
// buying (dashboard, browse/book, my orders, my farms) AND selling (my
// listings, incoming + nearby requests). Routes stay where they live today.
// Ordered to mirror the mobile app's tabs: Əsas, Kəşf et, Sifariş ver,
// Sifarişlərim (one merged list, both sides), Elanlarım, Təsərrüfatlarım,
// Yaxınlıqdakı sorğular – so the two clients feel like the same product.
const NAV_PATHS: Record<Section, NavItem[]> = {
  member: [
    { key: "dashboard", href: "/farmer", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
    { key: "discover", href: "/marketplace", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" },
    { key: "placeOrder", href: "/farmer/book", icon: "M3 9h18M3 9l1.5-5h15L21 9M3 9v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9M9 13a3 3 0 0 0 6 0" },
    { key: "myOrders", href: "/farmer/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "myListings", href: "/owner/fleet", icon: "M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
    { key: "myFarms", href: "/farmer/farms", icon: "M2 20h20M4 20V10l8-6 8 6v10" },
    { key: "myEquipment", href: "/farmer/equipment", icon: "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2 2.5-2.5z" },
    { key: "openRequests", href: "/owner/requests", icon: "M21 10c0 6-9 12-9 12s-9-6-9-12a9 9 0 0 1 18 0zM12 7v6m-3-3h6" },
    { key: "messages", href: "/messages", icon: MESSAGES_ICON },
    { key: "support", href: "/support", icon: SUPPORT_ICON },
    { key: "ai", href: "/ai", icon: AI_ICON },
    { key: "profile", href: "/profile", icon: PROFILE_ICON },
  ],
  operator: [
    { key: "today", href: "/operator", icon: "M12 8v4l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z", exact: true },
    { key: "jobQueue", href: "/operator/jobs", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "messages", href: "/messages", icon: MESSAGES_ICON },
    { key: "ai", href: "/ai", icon: AI_ICON },
    { key: "profile", href: "/profile", icon: PROFILE_ICON },
  ],
  admin: [
    { key: "overview", href: "/admin", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
    { key: "users", href: "/admin/users", icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
    { key: "moderation", href: "/admin/listings", icon: "M12 3l8 4v5c0 4.5-3 8-8 9-5-1-8-4.5-8-9V7l8-4zM9.5 12l2 2 3.5-3.5" },
    { key: "bookings", href: "/admin/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "payments", href: "/admin/payments", icon: "M2 9h20M2 14h20M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
    { key: "support", href: "/admin/support", icon: SUPPORT_ICON },
    { key: "legal", href: "/admin/legal", icon: LEGAL_ICON },
    { key: "messages", href: "/messages", icon: MESSAGES_ICON },
    { key: "ai", href: "/ai", icon: AI_ICON },
    { key: "profile", href: "/profile", icon: PROFILE_ICON },
  ],
};

// Admins are "us": one unified nav with the admin tools and the marketplace
// together, so there's no bazar/admin section to toggle between.
const ADMIN_UNIFIED_NAV: NavItem[] = [
  { key: "overview", href: "/admin", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
  { key: "moderation", href: "/admin/listings", icon: "M12 3l8 4v5c0 4.5-3 8-8 9-5-1-8-4.5-8-9V7l8-4zM9.5 12l2 2 3.5-3.5" },
  { key: "users", href: "/admin/users", icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
  { key: "support", href: "/admin/support", icon: SUPPORT_ICON },
  { key: "bookings", href: "/admin/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
  { key: "payments", href: "/admin/payments", icon: "M2 9h20M2 14h20M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
  { key: "legal", href: "/admin/legal", icon: LEGAL_ICON },
  { key: "discover", href: "/marketplace", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" },
  { key: "messages", href: "/messages", icon: MESSAGES_ICON },
  { key: "ai", href: "/ai", icon: AI_ICON },
  { key: "profile", href: "/profile", icon: PROFILE_ICON },
];

// Home route for each section's dashboard (used to detect the active root).
const SECTION_HOME: Record<Section, string> = {
  member: "/farmer",
  operator: "/operator",
  admin: "/admin",
};

const SECTION_COLOR: Record<Section, string> = {
  member: "#1f6b3a",
  operator: "#2c6fb0",
  admin: "#0f1a14",
};

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

export async function AppShell({
  section,
  user,
  children,
}: {
  section: Section;
  user: User;
  children: React.ReactNode;
}) {
  const t = await getT();
  const isAdmin = user.roles.includes("admin");
  // Admins get a single unified nav everywhere (no bazar/admin split); everyone
  // else uses the nav for the section they're in.
  const nav = isAdmin ? ADMIN_UNIFIED_NAV : NAV_PATHS[section];

  // Sections an account can switch to. Admins have one unified nav so there's
  // nothing to switch; operators still toggle between their area and the market.
  const switchableSections: Section[] = [
    "member",
    ...(user.roles.includes("operator") ? (["operator"] as Section[]) : []),
  ];
  const otherSections = isAdmin ? [] : switchableSections.filter((s) => s !== section);

  // Best-effort: failures shouldn't break the shell.
  const notif = await listNotifications().catch(() => ({ data: [], unread_count: 0 }));
  const items = notif.data ?? [];
  const unread = notif.unread_count ?? items.filter((n) => !n.read_at).length;

  // Token for the browser realtime client (the auth cookie is httpOnly).
  const realtimeToken = await getToken();

  // Shared sidebar body – rendered both in the fixed desktop rail and inside
  // the mobile drawer, so the two never drift out of sync.
  const sidebarBody = (
    <>
      <div className="px-5 py-4 border-b border-[var(--border)]">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="logo-mark w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-lg">
            F
          </span>
          <div>
            <div className="font-semibold leading-tight">{t.brand.name}</div>
            <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">
              {t.brand.tagline}
            </div>
          </div>
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            icon={<Icon d={item.icon} />}
            exact={item.exact}
          >
            {(t.nav as Record<string, string>)[item.key] ?? item.key}
          </NavLink>
        ))}
      </nav>

      {/* Section switcher: only shown when there's actually somewhere else to go
          (i.e. the user holds an operator/admin role). Plain members see nothing. */}
      {otherSections.length > 0 && (
        <div className="px-3 py-3 border-t border-[var(--border)]">
          <div className="text-[10px] uppercase tracking-wider text-[var(--muted)] px-2 mb-1.5">
            {t.nav.switchSection}
          </div>
          <div className="grid grid-cols-1 gap-0.5">
            {otherSections.map((s) => (
              <Link
                key={s}
                href={SECTION_HOME[s]}
                className="px-2 py-1.5 rounded-md text-xs text-[var(--muted)] hover:bg-[#f0f3ec]"
              >
                {t.role[s]} →
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Legal footer – always reachable from the shell. */}
      <div className="px-5 py-3 border-t border-[var(--border)] flex items-center gap-3 text-[11px] text-[var(--muted)]">
        <Link href="/terms" className="hover:text-[var(--foreground)]">
          {t.legal.terms}
        </Link>
        <span aria-hidden>·</span>
        <Link href="/privacy" className="hover:text-[var(--foreground)]">
          {t.legal.privacy}
        </Link>
      </div>
    </>
  );

  return (
    <div className="h-dvh overflow-hidden flex">
      {realtimeToken && <RealtimeBridge token={realtimeToken} userId={user.id} />}
      {/* Fixed sidebar – stays put; only the main area scrolls. */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-[var(--border)] bg-white flex-col h-full">
        {sidebarBody}
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <header className="h-14 shrink-0 border-b border-[var(--border)] bg-white sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <MobileSidebar>{sidebarBody}</MobileSidebar>
            <span className="badge badge-green shrink-0">{t.role[section]}</span>
            <div className="text-sm text-[var(--muted)] truncate hidden sm:block">
              {t.common.signedInAs}{" "}
              <span className="text-[var(--foreground)] font-medium">{user.name}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/ai"
              aria-label={t.ai.open}
              title={t.ai.open}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-sm font-medium text-[var(--primary)] bg-[#eaf2e6] hover:bg-[#dfeed9] transition-colors"
            >
              <Icon d={AI_ICON} />
              <span className="hidden sm:inline">{t.ai.navLabel}</span>
            </Link>
            <NotificationsBell initialItems={items} initialUnread={unread} />
            <LocaleToggle />
            <Avatar name={user.name} color={SECTION_COLOR[section]} size={32} />
            <div className="hidden sm:block">
              <div className="text-sm font-medium leading-tight">{user.name}</div>
              <div className="text-[10px] text-[var(--muted)]">
                {user.region ? `${user.region}` : "–"}
                {user.country ? ` · ${user.country.toUpperCase()}` : ""}
              </div>
            </div>
            <LogoutButton label={t.common.signOut} />
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="px-4 sm:px-6 py-6 max-w-[1400px] w-full mx-auto animate-rise">{children}</div>
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <div className="accent-rule mt-2" />
        {subtitle && <p className="text-sm text-[var(--muted)] mt-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

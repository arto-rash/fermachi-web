import Link from "next/link";
import React from "react";
import { BrandMark } from "./BrandMark";
import { Icon, type IconName } from "./ui";
import { AutoRefresh } from "./AutoRefresh";
import { PageTitleProvider, SetPageTitle } from "./PageTitle";
import { TopBar, HeaderIconLink } from "./TopBar";
import { NavLink } from "./NavLink";
import { NavActiveProvider } from "./NavActive";
import { FarmLoadingOverlay } from "./FarmLoader";
import { ProfileMenu } from "./ProfileMenu";
import { LocaleToggle } from "./LocaleToggle";
import { NotificationsBell } from "./NotificationsBell";
import { MobileTabBar } from "./MobileTabBar";
import { RealtimeBridge } from "./RealtimeBridge";
import { WhatsAppHeaderLink } from "./WhatsAppFab";
import { getT } from "@/lib/locale";
import { getToken } from "@/lib/api";
import { adminInboxCounts, getContact, getTractorCatalog, listConversations, listNotifications } from "@/lib/services";
import { ADMIN_MARKET_HREF, ADMIN_NAV_GROUPS } from "@/lib/admin-nav";
import { loginHref } from "@/lib/guest";
import type { User } from "@/lib/api-types";

// A "section" is a UI area, not a user role. Every member uses the single,
// unified "member" marketplace section (which merges buying + selling);
// admin is a separate area, gated by role.
export type Section = "member" | "admin";

type NavItem = { key: string; href: string; icon: IconName; exact?: boolean; match?: string[] };

// The member section is ONE menu spanning both sides of the marketplace:
// A short nav, mirroring the mobile tab bar: Əsas, Bazar, Sifarişlər,
// Elanlarım, Mesajlar, FermachiAI, Profil. Everything else (farms, equipment,
// nearby requests, support) lives one tap away on the home "Xidmətlər" card,
// exactly like the mobile "+" sheet – so the two clients feel like one product.
const MEMBER_NAV: NavItem[] = [
  // Home is the marketplace, as in the app (one screen, not Əsas + Kəşf et).
  { key: "dashboard", href: "/", icon: "home", exact: true, match: ["/marketplace", "/book"] },
  // HƏRRAC (disabled): { key: "auctions", href: "/auctions", icon: "gavel", match: ["/auctions", "/auctions/mine"] },
  { key: "news", href: "/blog", icon: "news" },
  { key: "myOrders", href: "/bookings", icon: "receipt" },
  { key: "myListings", href: "/listings", icon: "tags" },
  // Farms and equipment had no desktop entry point at all: on phones they
  // live in the "+" sheet, but the sidebar is the only nav a laptop has.
  { key: "myFarms", href: "/farms", icon: "map" },
  { key: "myEquipment", href: "/equipment", icon: "wrench" },
  { key: "messages", href: "/messages", icon: "chat" },
  { key: "ai", href: "/ai?new=1", icon: "sparkles", match: ["/ai"] },
  { key: "profile", href: "/profile", icon: "profile" },
];

// What a signed-out visitor can reach: browsing, and the pages that explain
// the product. Everything else needs an account, so it isn't advertised here.
const GUEST_NAV: NavItem[] = [
  { key: "dashboard", href: "/", icon: "home", exact: true, match: ["/marketplace"] },
  // HƏRRAC (disabled): { key: "auctions", href: "/auctions", icon: "gavel", match: ["/auctions"] },
  // The assistant is the product's differentiator, so guests see it too — the
  // link just goes through sign-in.
  { key: "ai", href: loginHref("/ai", "ai"), icon: "sparkles" },
  { key: "news", href: "/blog", icon: "news" },
];

export async function AppShell({
  section,
  user,
  children,
}: {
  section: Section;
  /** null = signed-out visitor: browsing works, actions lead to sign-in. */
  user: User | null;
  children: React.ReactNode;
}) {
  const t = await getT();
  const isGuest = !user;
  const isAdmin = !!user?.roles.includes("admin");
  // An admin inside the panel gets the grouped admin nav. Outside it (they
  // pressed "Bazara keç") they see the member nav, with Home past the admin
  // redirect on "/" and a way back to the panel.
  const inPanel = isAdmin && section === "admin";
  const nav = isGuest
    ? GUEST_NAV
    : isAdmin
      ? MEMBER_NAV.map((n) => (n.key === "dashboard" ? { ...n, href: ADMIN_MARKET_HREF } : n))
      : [...MEMBER_NAV];

  // Tractor entries by account type: a farmer orders work (once it's open),
  // an owner finds nearby jobs, an operator answers invites. Best-effort: no catalog, no farmer entry.
  const tractorOpen = !!user?.is_farmer && !isAdmin && (await getTractorCatalog().then((c) => c.enabled).catch(() => false));
  const tractor = { order: tractorOpen, jobs: !!user?.is_tractor_owner && !isAdmin, invites: !!user?.is_operator && !isAdmin };
  const tractorNav: NavItem[] = [
    ...(tractor.order ? [{ key: "tractorOrder", href: "/tractor/new", icon: "tractor" as const }] : []),
    ...(tractor.jobs ? [{ key: "tractorJobs", href: "/tractor/jobs", icon: "navigate" as const }] : []),
    ...(tractor.jobs ? [{ key: "tractorPlanning", href: "/tractor/planning", icon: "chart" as const }] : []),
    ...(tractor.invites ? [{ key: "tractorInvites", href: "/tractor/invites", icon: "send" as const }] : []),
  ];
  if (tractorNav.length) {
    const at = nav.findIndex((n) => n.key === "myEquipment") + 1;
    nav.splice(at, 0, ...tractorNav);
  }

  // Work waiting for an admin, for the nav badges. Best-effort like the bell.
  const inbox = isAdmin ? await adminInboxCounts().catch(() => null) : null;

  // Best-effort: failures shouldn't break the shell. Guests have no inbox.
  const notif = isGuest
    ? { data: [], unread_count: 0 }
    : await listNotifications().catch(() => ({ data: [], unread_count: 0 }));
  const items = notif.data ?? [];
  const unread = notif.unread_count ?? items.filter((n) => !n.read_at).length;

  // Token for the browser realtime client (the auth cookie is httpOnly).
  const realtimeToken = isGuest ? null : await getToken();

  // Unread messages for the header's chat icon (best-effort, like the bell).
  const unreadMessages = isGuest
    ? 0
    : await listConversations({ per_page: 50 })
        .then((r) => (r.data ?? []).reduce((n, c) => n + (c.unread_count ?? 0), 0))
        .catch(() => 0);

  // WhatsApp contact button for the customer app (member section only, not
  // admin). Best-effort: a settings fetch failure just hides the button.
  const contact = section === "member" ? await getContact().catch(() => null) : null;
  const whatsappNumber = contact?.whatsapp || contact?.phone || null;

  const navLabel = (key: string) => {
    const v = (t.nav as unknown as Record<string, unknown>)[key];
    return typeof v === "string" ? v : key;
  };

  // Shared sidebar body – rendered both in the fixed desktop rail and inside
  // the mobile drawer, so the two never drift out of sync.
  const sidebarBody = (
    <>
      <div className="h-14 shrink-0 px-5 border-b border-[var(--border)] flex items-center">
        <Link href="/" className="flex items-center gap-2.5">
          <BrandMark size={34} />
          <div>
            <div className="font-semibold leading-tight">{t.brand.name}</div>
            <div className="text-[10px] text-[var(--muted)] uppercase tracking-wider">
              {t.brand.tagline}
            </div>
          </div>
        </Link>
      </div>

      {inPanel ? (
        <nav className="flex-1 px-3 py-3 overflow-y-auto">
          {ADMIN_NAV_GROUPS.map((group) => (
            <div key={group.key} className="pb-2">
              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                {t.nav.groups[group.key]}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    icon={<Icon name={item.icon} size={22} />}
                    exact={item.exact}
                    match={item.match}
                    count={item.badge ? inbox?.[item.badge] : undefined}
                  >
                    {navLabel(item.key)}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>
      ) : (
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            icon={<Icon name={item.icon} size={22} />}
            exact={item.exact}
            match={item.match}
          >
            {navLabel(item.key)}
          </NavLink>
        ))}

        {/* Guests have one nav item, so the invitation sits right under it
            rather than stranded at the bottom of an empty rail. */}
        {isGuest && (
          <div className="pt-3">
            <div className="rounded-xl bg-[var(--primary-soft)] p-3.5">
              <div className="text-sm font-semibold">{t.guest.joinTitle}</div>
              <p className="text-xs text-[var(--muted)] mt-0.5 leading-snug">{t.guest.joinBlurb}</p>
              <div className="mt-3 grid gap-2">
                <Link href="/register" className="btn btn-primary btn-sm w-full justify-center">
                  {t.login.register}
                </Link>
                <Link href="/login" className="btn btn-outline btn-sm w-full justify-center bg-[var(--card)]">
                  {t.login.signIn}
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      )}

      {/* Admins move between the panel and the marketplace with one switch. */}
      {isAdmin && (
        <div className="px-3 py-2 border-t border-[var(--border)]">
          <NavLink
            href={inPanel ? ADMIN_MARKET_HREF : "/admin"}
            icon={<Icon name={inPanel ? "store" : "shield"} size={22} />}
            count={inPanel ? undefined : inbox?.total}
            plain
          >
            {inPanel ? t.nav.goMarket : t.nav.backToPanel}
          </NavLink>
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

  // Tab screens (no back arrow) and the signed-in home, per kind of user.
  const home = isAdmin ? "/admin" : "/";
  const tabRoots = isGuest
    ? ["/", /* HƏRRAC (disabled): "/auctions", */ "/ai"]
    : isAdmin
      ? ["/admin", "/admin/listings", "/admin/support", "/admin/bookings", "/", "/profile", ...ADMIN_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.href))]
      : ["/", "/listings", "/bookings", "/profile"];

  return (
    <NavActiveProvider>
    <PageTitleProvider>
    <FarmLoadingOverlay />
    <div className="h-dvh overflow-hidden flex">
      {realtimeToken && user && <RealtimeBridge token={realtimeToken} userId={user.id} />}
      {/* Fixed sidebar – stays put; only the main area scrolls. */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-[var(--border)] bg-[var(--card)] flex-col h-full">
        {sidebarBody}
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <TopBar
          home={home}
          tabRoots={tabRoots}
          whatsapp={whatsappNumber ? <WhatsAppHeaderLink phone={whatsappNumber} label="WhatsApp" /> : null}
          actions={
            isGuest ? (
              // A visitor has no inbox: language and sign-in instead, as before.
              <span className="flex items-center gap-2 pr-2">
                <LocaleToggle />
                {/* Wrapper toggles: unlayered .btn sets display and beats lg:hidden. */}
                <span className="lg:hidden">
                  <Link href="/login" className="btn btn-outline btn-sm whitespace-nowrap">
                    {t.login.signIn}
                  </Link>
                </span>
              </span>
            ) : (
              <>
                <HeaderIconLink href="/messages" icon="chat" count={unreadMessages} label={t.nav.messages} />
                <NotificationsBell initialItems={items} initialUnread={unread} />
              </>
            )
          }
          desktopActions={
            isGuest ? (
              <>
                <Link href={loginHref("/ai", "ai")} className="btn btn-ghost btn-sm text-[var(--primary)]">
                  <Icon name="sparkles" size={18} />
                  {t.ai.navLabel}
                </Link>
                <Link href="/login" className="btn btn-outline btn-sm whitespace-nowrap">
                  {t.login.signIn}
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  {t.login.register}
                </Link>
              </>
            ) : (
              <>
                <Link href="/ai?new=1" className="btn btn-ghost btn-sm text-[var(--primary)]">
                  <Icon name="sparkles" size={18} />
                  {t.ai.navLabel}
                </Link>
                <LocaleToggle />
                <ProfileMenu
                  name={user.name}
                  region={user.region}
                  country={user.country}
                  color="var(--primary)"
                  avatarUrl={user.avatar_url}
                />
              </>
            )
          }
        />

        <main className="flex-1 min-h-0 overflow-y-auto">
          {/* pb on phones clears the fixed tab bar (52px + safe area). */}
          <div className="px-4 min-[600px]:px-6 pt-2 pb-28 min-[600px]:pb-8 lg:pt-6 max-w-[1200px] w-full mx-auto animate-rise">
            {children}
          </div>
        </main>
      </div>
      {/* Phone navigation, mirroring the app's tab bar. */}
      <MobileTabBar isGuest={isGuest} isAdmin={isAdmin} inPanel={inPanel} inbox={inbox} registerHref="/register" tractor={tractor} />
      {/* Keeps the badges current for work that arrives without a
          notification (bookings, auctions). Paused while someone is typing. */}
      {isAdmin && <AutoRefresh seconds={60} />}
    </div>
    </PageTitleProvider>
    </NavActiveProvider>
  );
}

/**
 * A screen's title and actions. The title goes to the top bar (as in the app);
 * what's left here is the optional one-line subtitle and the actions.
 */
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
    <>
      <SetPageTitle title={title} />
      {(subtitle || actions) && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          {subtitle && <p className="text-sm text-[var(--muted)]">{subtitle}</p>}
          {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
        </div>
      )}
    </>
  );
}

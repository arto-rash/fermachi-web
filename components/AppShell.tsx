import Link from "next/link";
import React from "react";
import { BrandMark } from "./BrandMark";
import { Chevron } from "./ui";
import { NavLink } from "./NavLink";
import { NavActiveProvider } from "./NavActive";
import { FarmLoadingOverlay } from "./FarmLoader";
import { ProfileMenu } from "./ProfileMenu";
import { LocaleToggle } from "./LocaleToggle";
import { NotificationsBell } from "./NotificationsBell";
import { MobileSidebar } from "./MobileSidebar";
import { MobileTabBar } from "./MobileTabBar";
import { RealtimeBridge } from "./RealtimeBridge";
import { WhatsAppFab, WhatsAppHeaderLink } from "./WhatsAppFab";
import { getT } from "@/lib/locale";
import { getToken } from "@/lib/api";
import { getContact, listNotifications } from "@/lib/services";
import { loginHref } from "@/lib/guest";
import type { User } from "@/lib/api-types";

// A "section" is a UI area, not a user role. Every member uses the single,
// unified "member" marketplace section (which merges buying + selling);
// admin is a separate area, gated by role.
export type Section = "member" | "admin";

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
const BANNERS_ICON =
  "M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM21 16l-5-5-4 4-2-2-6 6";
// Gear – site settings (contact block).
const SETTINGS_ICON =
  "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 13a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z";
const GAVEL_ICON =
  "M13.5 3.5 20.5 10.5 17.5 13.5 10.5 6.5zM12 8l-8.5 8.5 3 3L15 11M3.5 21h10";
// Newspaper – the agrarian news section.
const NEWS_ICON =
  "M4 5h13v14H5a1 1 0 0 1-1-1V5zM17 8h3v9a2 2 0 0 1-3 0V8zM7 8h7M7 11h7M7 14h4";
// Plus in a circle – staff adding a listing.
const PLUS_ICON = "M12 8v8M8 12h8M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z";
// Eye – admin oversight of user conversations.
const EYE_ICON = "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z";

type NavItem = { key: string; href: string; icon: string; exact?: boolean; match?: string[] };

// The member section is ONE menu spanning both sides of the marketplace:
// A short nav, mirroring the mobile tab bar: Əsas, Bazar, Sifarişlər,
// Elanlarım, Mesajlar, FermachiAI, Profil. Everything else (farms, equipment,
// nearby requests, support) lives one tap away on the home "Xidmətlər" card,
// exactly like the mobile "+" sheet – so the two clients feel like one product.
const NAV_PATHS: Record<Section, NavItem[]> = {
  member: [
    { key: "dashboard", href: "/farmer", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
    { key: "discover", href: "/marketplace", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3", match: ["/farmer/book"] },
    { key: "auctions", href: "/auctions", icon: GAVEL_ICON, match: ["/auctions", "/farmer/auctions"] },
    { key: "news", href: "/blog", icon: NEWS_ICON },
    { key: "myOrders", href: "/farmer/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "myListings", href: "/farmer/listings", icon: "M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
    // Farms and equipment had no desktop entry point at all: on phones they
    // live in the "+" sheet, but the sidebar is the only nav a laptop has.
    { key: "myFarms", href: "/farmer/farms", icon: "M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13l-5.5 2-6-2zM9 4.5v13M15 6.5v13" },
    { key: "myEquipment", href: "/farmer/equipment", icon: "M14.5 6.5a4.3 4.3 0 0 0-5.7 5.7L3.5 17.5l3 3 5.3-5.3a4.3 4.3 0 0 0 5.7-5.7L14 13l-3-3 3.5-3.5z" },
    { key: "messages", href: "/messages", icon: MESSAGES_ICON },
    { key: "ai", href: "/ai?new=1", icon: AI_ICON, match: ["/ai"] },
    { key: "profile", href: "/profile", icon: PROFILE_ICON },
  ],
  admin: [
    { key: "overview", href: "/admin", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
    { key: "stats", href: "/admin/stats", icon: "M4 4v16h16M8 16v-5M12.5 16V8M17 16v-3" },
    { key: "users", href: "/admin/users", icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
    { key: "moderation", href: "/admin/listings", icon: "M12 3l8 4v5c0 4.5-3 8-8 9-5-1-8-4.5-8-9V7l8-4zM9.5 12l2 2 3.5-3.5" },
    { key: "bookings", href: "/admin/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
    { key: "payments", href: "/admin/payments", icon: "M2 9h20M2 14h20M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
    { key: "support", href: "/admin/support", icon: SUPPORT_ICON },
    { key: "conversations", href: "/admin/conversations", icon: EYE_ICON },
    { key: "legal", href: "/admin/legal", icon: LEGAL_ICON },
    { key: "banners", href: "/admin/banners", icon: BANNERS_ICON },
    { key: "messages", href: "/messages", icon: MESSAGES_ICON },
    { key: "ai", href: "/ai?new=1", icon: AI_ICON, match: ["/ai"] },
    { key: "profile", href: "/profile", icon: PROFILE_ICON },
  ],
};

// Admins are "us": one unified nav with the admin tools and the marketplace
// together, so there's no bazar/admin section to toggle between.
const ADMIN_UNIFIED_NAV: NavItem[] = [
  { key: "overview", href: "/admin", icon: "M3 12 12 3l9 9M5 10v10h14V10", exact: true },
  { key: "stats", href: "/admin/stats", icon: "M4 4v16h16M8 16v-5M12.5 16V8M17 16v-3" },
  { key: "moderation", href: "/admin/listings", icon: "M12 3l8 4v5c0 4.5-3 8-8 9-5-1-8-4.5-8-9V7l8-4zM9.5 12l2 2 3.5-3.5" },
  { key: "users", href: "/admin/users", icon: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0" },
  { key: "support", href: "/admin/support", icon: SUPPORT_ICON },
  { key: "conversations", href: "/admin/conversations", icon: EYE_ICON },
  { key: "bookings", href: "/admin/bookings", icon: "M4 6h16M4 12h16M4 18h10" },
  { key: "payments", href: "/admin/payments", icon: "M2 9h20M2 14h20M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" },
  { key: "legal", href: "/admin/legal", icon: LEGAL_ICON },
  { key: "banners", href: "/admin/banners", icon: BANNERS_ICON },
  { key: "settings", href: "/admin/settings", icon: SETTINGS_ICON },
  { key: "discover", href: "/marketplace", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" },
  { key: "adminAuctions", href: "/admin/auctions", icon: GAVEL_ICON, match: ["/admin/auctions", "/auctions"] },
  // Staff post stock themselves: the admin form (any seller, live at once) and
  // the plain member page for anything an admin lists under their own name.
  { key: "addListing", href: "/admin/listings/new", icon: PLUS_ICON },
  { key: "myListings", href: "/farmer/listings", icon: "M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { key: "messages", href: "/messages", icon: MESSAGES_ICON },
  { key: "ai", href: "/ai?new=1", icon: AI_ICON, match: ["/ai"] },
  { key: "profile", href: "/profile", icon: PROFILE_ICON },
];

// Home route for each section's dashboard (used to detect the active root).
const SECTION_HOME: Record<Section, string> = {
  member: "/farmer",
  admin: "/admin",
};

const SECTION_COLOR: Record<Section, string> = {
  member: "#1f6b3a",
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

// What a signed-out visitor can reach: browsing, and the pages that explain
// the product. Everything else needs an account, so it isn't advertised here.
const GUEST_NAV: NavItem[] = [
  { key: "discover", href: "/marketplace", icon: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3" },
  { key: "auctions", href: "/auctions", icon: GAVEL_ICON, match: ["/auctions"] },
  // The assistant is the product's differentiator, so guests see it too — the
  // link just goes through sign-in.
  { key: "ai", href: loginHref("/ai", "ai"), icon: AI_ICON },
  { key: "news", href: "/blog", icon: NEWS_ICON },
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
  // Admins get a single unified nav everywhere (no bazar/admin split); everyone
  // else uses the nav for the section they're in.
  const nav = isGuest ? GUEST_NAV : isAdmin ? ADMIN_UNIFIED_NAV : NAV_PATHS[section];

  // Members have a single unified marketplace section; admins have their own
  // unified nav. There's nowhere else to switch to, so the switcher is empty.
  const otherSections: Section[] = [];

  // Best-effort: failures shouldn't break the shell. Guests have no inbox.
  const notif = isGuest
    ? { data: [], unread_count: 0 }
    : await listNotifications().catch(() => ({ data: [], unread_count: 0 }));
  const items = notif.data ?? [];
  const unread = notif.unread_count ?? items.filter((n) => !n.read_at).length;

  // Token for the browser realtime client (the auth cookie is httpOnly).
  const realtimeToken = isGuest ? null : await getToken();

  // WhatsApp contact button for the customer app (member section only, not
  // admin). Best-effort: a settings fetch failure just hides the button.
  const contact = section === "member" ? await getContact().catch(() => null) : null;
  const whatsappNumber = contact?.whatsapp || contact?.phone || null;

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

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map((item) => (
          <NavLink
            key={item.href}
            href={item.href}
            icon={<Icon d={item.icon} />}
            exact={item.exact}
            match={item.match}
          >
            {(t.nav as Record<string, string>)[item.key] ?? item.key}
          </NavLink>
        ))}

        {/* Guests have one nav item, so the invitation sits right under it
            rather than stranded at the bottom of an empty rail. */}
        {isGuest && (
          <div className="pt-3">
            <div className="rounded-xl bg-[#eaf2e6] p-3.5">
              <div className="text-sm font-semibold">{t.guest.joinTitle}</div>
              <p className="text-xs text-[var(--muted)] mt-0.5 leading-snug">{t.guest.joinBlurb}</p>
              <div className="mt-3 grid gap-2">
                <Link href="/register" className="btn btn-primary btn-sm w-full justify-center">
                  {t.login.register}
                </Link>
                <Link href="/login" className="btn btn-outline btn-sm w-full justify-center bg-white">
                  {t.login.signIn}
                </Link>
              </div>
            </div>
          </div>
        )}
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
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-xs text-[var(--muted)] hover:bg-[#f0f3ec]"
              >
                {t.role[s]} <Chevron dir="right" size={12} className="opacity-70" />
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
    <NavActiveProvider>
    <FarmLoadingOverlay />
    <div className="h-dvh overflow-hidden flex">
      {realtimeToken && user && <RealtimeBridge token={realtimeToken} userId={user.id} />}
      {/* Fixed sidebar – stays put; only the main area scrolls. */}
      <aside className="hidden lg:flex w-64 shrink-0 border-r border-[var(--border)] bg-white flex-col h-full">
        {sidebarBody}
      </aside>

      <div className="flex-1 flex flex-col min-w-0 h-full">
        <header className="h-14 shrink-0 border-b border-[var(--border)] bg-white sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Guests navigate from the bottom bar (like the app), so the phone
                header carries a full-size brand instead of a drawer handle. */}
            {isGuest ? (
              <Link href="/marketplace" className="flex items-center gap-2.5 lg:hidden">
                <BrandMark size={32} />
                <span className="font-bold text-lg tracking-tight">{t.brand.name}</span>
              </Link>
            ) : (
              <>
                <span className="hidden lg:block">
                  <MobileSidebar>{sidebarBody}</MobileSidebar>
                </span>
                {/* .badge sets display:inline-flex, which beats Tailwind's
                    `hidden` — hide it with a wrapper. */}
                <span className="hidden lg:block">
                  <span className="badge badge-green shrink-0">{t.role[section]}</span>
                </span>
                {/* Phones navigate from the bottom bar, so the top bar carries
                    the brand instead of a drawer handle and a role chip. */}
                <Link href="/farmer" className="flex items-center gap-2.5 lg:hidden">
                  <BrandMark size={30} />
                  <span className="font-bold text-lg tracking-tight">{t.brand.name}</span>
                </Link>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {isGuest ? (
              // The whole point of guest mode: these two are always one tap
              // away, on every screen, at the top.
              <>
                {/* On phones the assistant and "register" live in the bottom
                    bar (as in the app), so the header stays uncluttered: brand,
                    language, sign in. Desktop keeps the full set. */}
                <Link
                  href={loginHref("/ai", "ai")}
                  aria-label={t.ai.open}
                  title={t.ai.open}
                  className="hidden lg:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-sm font-medium text-[var(--primary)] bg-[#eaf2e6] hover:bg-[#dfeed9] transition-colors"
                >
                  <Icon d={AI_ICON} />
                  <span>{t.ai.navLabel}</span>
                </Link>
                <LocaleToggle />
                <Link href="/login" className="btn btn-outline btn-sm whitespace-nowrap">
                  {t.login.signIn}
                </Link>
                {/* .btn sets display:inline-flex, which would beat Tailwind's
                    `hidden` — hide via a wrapper instead. */}
                <span className="hidden lg:block">
                  <Link href="/register" className="btn btn-primary btn-sm">
                    {t.login.register}
                  </Link>
                </span>
              </>
            ) : (
              <>
                {/* The phone header mirrors the app's: contact + inbox only.
                    The assistant, language and account are a tab, a banner and
                    the Profile screen respectively, so repeating them here just
                    crowded a 390px bar. Desktop keeps the full set. */}
                <Link
                  href="/ai?new=1"
                  aria-label={t.ai.open}
                  title={t.ai.open}
                  className="hidden lg:inline-flex items-center gap-1.5 h-9 px-2.5 rounded-lg text-sm font-medium text-[var(--primary)] bg-[#eaf2e6] hover:bg-[#dfeed9] transition-colors"
                >
                  <Icon d={AI_ICON} />
                  <span>{t.ai.navLabel}</span>
                </Link>
                {whatsappNumber && <WhatsAppHeaderLink phone={whatsappNumber} label="WhatsApp" />}
                <NotificationsBell initialItems={items} initialUnread={unread} />
                <span className="hidden lg:block">
                  <LocaleToggle />
                </span>
                <span className="hidden lg:block">
                  <ProfileMenu
                    name={user.name}
                    region={user.region}
                    country={user.country}
                    color={SECTION_COLOR[section]}
                    avatarUrl={user.avatar_url}
                  />
                </span>
              </>
            )}
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto">
          {/* pb on phones clears the fixed tab bar (58px + safe area). */}
          <div className="px-4 sm:px-6 py-6 pb-24 lg:pb-6 max-w-[1400px] w-full mx-auto animate-rise">
            {children}
          </div>
        </main>
      </div>
      {/* Phone navigation, mirroring the app's tab bar. */}
      <MobileTabBar isGuest={isGuest} isAdmin={isAdmin} registerHref="/register" />
      {whatsappNumber && <WhatsAppFab phone={whatsappNumber} label="WhatsApp" />}
    </div>
    </NavActiveProvider>
  );
}

// Every page opens on the same green hero band as the dashboard, so the whole
// app speaks one language (mirrors the mobile screens' green headers).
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
    <div className="hero-panel rounded-3xl px-6 py-6 sm:px-8 mb-6 flex items-center justify-between gap-4 flex-wrap">
      <div className="relative z-10">
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-white/75 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="relative z-10 flex items-center gap-2">{actions}</div>}
    </div>
  );
}

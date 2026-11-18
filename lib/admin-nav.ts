import type { IconName } from "@/components/ui";
import type { AdminInboxCounts } from "@/lib/api-types";

/**
 * The admin panel's navigation, shared by the sidebar (AppShell) and the phone
 * menu sheet (MobileTabBar) so the two never drift apart. Grouped by the job
 * it serves; `badge` names the inbox count shown beside the item.
 */
export type AdminNavItem = {
  key: string;
  href: string;
  icon: IconName;
  exact?: boolean;
  match?: string[];
  badge?: keyof AdminInboxCounts;
};

export type AdminNavGroup = { key: "work" | "market" | "content" | "analytics"; items: AdminNavItem[] };

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    key: "work",
    items: [
      { key: "inbox", href: "/admin", icon: "home", exact: true, badge: "total" },
      // MARKET (disabled): { key: "adminListings", href: "/admin/listings", icon: "shield", badge: "listings_pending" },
      { key: "support", href: "/admin/support", icon: "help", badge: "support_awaiting" },
      // Owners and operators waiting for approval (the tractor side).
      { key: "approvals", href: "/admin/approvals", icon: "tractor", badge: "approvals_pending" },
    ],
  },
  {
    key: "market",
    items: [
      { key: "adminBookings", href: "/admin/bookings", icon: "receipt", badge: "bookings_attention" },
      { key: "payments", href: "/admin/payments", icon: "card" },
      { key: "adminAi", href: "/admin/ai", icon: "sparkles" },
      { key: "users", href: "/admin/users", icon: "users" },
      // HƏRRAC (disabled): { key: "adminAuctions", href: "/admin/auctions", icon: "gavel", badge: "auctions_attention" },
      { key: "conversations", href: "/admin/conversations", icon: "eye" },
    ],
  },
  {
    key: "content",
    items: [
      { key: "banners", href: "/admin/banners", icon: "image" },
      { key: "legal", href: "/admin/legal", icon: "doc" },
      { key: "contact", href: "/admin/settings", icon: "call" },
      { key: "tractorPrices", href: "/admin/tractor-prices", icon: "cash" },
    ],
  },
  {
    key: "analytics",
    items: [
      { key: "stats", href: "/admin/stats", icon: "chart" },
      { key: "activity", href: "/admin/activity", icon: "time" },
    ],
  },
];

/** MARKET (disabled): where "Bazara keç" landed; nothing links it now. */
export const ADMIN_MARKET_HREF = "/bazar";

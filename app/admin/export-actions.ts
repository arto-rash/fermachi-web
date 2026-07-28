"use server";

import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tListingType, tPaymentMethod, tService, tStatus } from "@/lib/i18n";
import {
  adminListBookings,
  adminListListings,
  adminListPayments,
  adminListUsers,
  adminListingStats,
  adminVisitors,
  pickArray,
} from "@/lib/services";

export type ExportType = "users" | "bookings" | "listings" | "payments" | "visitors" | "listing-stats";

/**
 * The filters currently applied on screen. Exports must match what the admin
 * is looking at, so the same params ride along to the API.
 */
export type ExportFilters = {
  from?: string;
  to?: string;
  platform?: string;
  /** listing-stats: rolling window in days and the sort column. */
  days?: number;
  sort?: "views" | "orders" | "conversion";
  /** listings: the moderation tab currently shown. */
  status?: "pending" | "approved" | "rejected" | "all";
};

export type ExportDataset = {
  title: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
};

// Pull the whole dataset (the admin lists cap per_page at 1000 server-side).
const ALL = { per_page: 1000 } as const;
const DASH = "–";

/**
 * Build a localized, flat table for the requested admin resource. Format-agnostic
 * (headers + rows); the client turns it into .xlsx or a printable PDF. Runs on the
 * server so it can use the auth cookie + i18n + formatters.
 */
export async function getExportData(type: ExportType, filters: ExportFilters = {}): Promise<ExportDataset> {
  const t = await getT();
  const locale = await getLocale();
  const ex = t.admin.export;

  // The visit log behind the traffic numbers, with the screen's filters.
  if (type === "visitors") {
    const s = t.admin.stats;
    const rows = pickArray(
      await adminVisitors({ from: filters.from, to: filters.to, platform: filters.platform, per_page: 1000 }),
    );
    const platformName: Record<string, string> = { web: s.pWeb, mobile: s.pMobile, lp: s.pLp };
    return {
      title: s.visitorLog,
      filename: "visitors",
      headers: [s.vTime, s.vSource, s.vDevice, s.vOs, s.vOpenedFrom, s.vStayed, s.tViews, s.vUser],
      rows: rows.map((v) => [
        fmtDateTime(v.at, locale),
        platformName[v.platform ?? ""] ?? DASH,
        v.device,
        v.os,
        v.in_app ? s.vInApp : s.vBrowser,
        `${v.stayed_seconds}s`,
        v.listing_views,
        v.user?.name ?? DASH,
      ]),
    };
  }

  // Per-listing funnel, honoring the table's window + sort.
  if (type === "listing-stats") {
    const s = t.admin.stats;
    const rows = pickArray(
      await adminListingStats({ sort: filters.sort, days: filters.days || undefined, per_page: 1000 }),
    );
    return {
      title: s.products,
      filename: "listing-stats",
      headers: [s.tProduct, ex.provider, s.tViews, s.tOrders, s.tCompleted, s.tConversion],
      rows: rows.map((r) => [
        r.title,
        r.provider?.name ?? DASH,
        r.views,
        r.orders,
        r.completed,
        r.conversion == null ? DASH : `${(r.conversion * 100).toFixed(1)}%`,
      ]),
    };
  }

  if (type === "users") {
    const rows = pickArray(await adminListUsers(ALL));
    return {
      title: t.admin.users.title,
      filename: "users",
      headers: [
        t.admin.users.tUser,
        ex.email,
        ex.phone,
        t.admin.users.tRoles,
        t.admin.users.tRegion,
        t.admin.users.tJoined,
        t.admin.users.tStatus,
      ],
      rows: rows.map((u) => [
        u.name,
        u.email ?? DASH,
        u.phone ?? DASH,
        (u.roles ?? []).join(", "),
        [u.region, u.country ? u.country.toUpperCase() : null].filter(Boolean).join(" · ") || DASH,
        fmtDateTime(u.created_at, locale),
        u.is_active === false ? t.admin.users.suspended : t.admin.users.active,
      ]),
    };
  }

  if (type === "bookings") {
    const rows = pickArray(await adminListBookings(ALL));
    return {
      title: t.admin.bookings.title,
      filename: "bookings",
      headers: [
        t.admin.bookings.tBooking,
        t.admin.bookings.tFarmer,
        t.admin.bookings.tTractorOwner,
        t.admin.bookings.tService,
        t.admin.bookings.tStatus,
        t.admin.bookings.tTotal,
        t.admin.bookings.tScheduled,
      ],
      rows: rows.map((b) => [
        b.reference,
        b.customer?.name ?? DASH,
        b.provider?.name ?? DASH,
        tService(t, b.category?.slug, b.category?.name),
        tStatus(t, b.status),
        fmtMoney(b.final_price ?? b.quoted_price ?? 0, b.currency, locale),
        b.scheduled_for ? fmtDateTime(b.scheduled_for, locale) : DASH,
      ]),
    };
  }

  if (type === "listings") {
    // Match the moderation tab the admin is looking at.
    const rows = pickArray(await adminListListings(filters.status ?? "all", ALL));
    return {
      title: t.nav.moderation,
      filename: "listings",
      headers: [ex.title, ex.type, t.admin.bookings.tService, ex.provider, ex.status, ex.price],
      rows: rows.map((l) => [
        l.title,
        tListingType(t, l.type),
        tService(t, l.category?.slug, l.category?.name),
        l.provider?.name ?? DASH,
        l.approval_status ? tStatus(t, l.approval_status) : DASH,
        l.price != null ? fmtMoney(l.price, l.currency, locale) : DASH,
      ]),
    };
  }

  // payments
  const rows = pickArray(await adminListPayments(ALL));
  return {
    title: t.admin.payments.title,
    filename: "payments",
    headers: [
      t.admin.payments.tPayment,
      t.admin.payments.tBooking,
      t.admin.payments.tMethod,
      t.admin.payments.tStatus,
      t.admin.payments.tAmount,
      t.admin.payments.tCreated,
    ],
    rows: rows.map((p) => [
      p.id,
      p.booking_id ?? DASH,
      tPaymentMethod(t, p.method),
      tStatus(t, p.status),
      fmtMoney(p.amount, p.currency, locale),
      fmtDateTime(p.created_at, locale),
    ]),
  };
}

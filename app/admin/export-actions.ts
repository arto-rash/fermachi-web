"use server";

import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tListingType, tPaymentMethod, tService, tStatus } from "@/lib/i18n";
import type { ApprovalState, User } from "@/lib/api-types";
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
  /** The status pill currently shown (listings, users, bookings, payments). */
  status?: string;
  /** The search box. */
  q?: string;
  /** bookings: only the ones the work inbox flagged. */
  attention?: boolean;
};

export type ExportDataset = {
  title: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  /** Rows matching the filters; more than `rows.length` when the cap cut it. */
  total: number;
};

// Pull the whole dataset (the admin lists cap per_page at 1000 server-side).
const ALL = { per_page: 1000 } as const;

const totalOf = (res: { meta?: { total?: number } }, shown: number) => res.meta?.total ?? shown;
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
    const res = await adminVisitors({ from: filters.from, to: filters.to, platform: filters.platform, per_page: 1000 });
    const rows = pickArray(res);
    const platformName: Record<string, string> = { web: s.pWeb, mobile: s.pMobile, lp: s.pLp };
    return {
      title: s.visitorLog,
      filename: "visitors",
      total: totalOf(res, rows.length),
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
    const res = await adminListingStats({ sort: filters.sort, days: filters.days || undefined, per_page: 1000 });
    const rows = pickArray(res);
    return {
      title: s.products,
      filename: "listing-stats",
      total: totalOf(res, rows.length),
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
    /** Fermer / Traktor sahibi / Operator, with "(Yoxlanılır)" or "(Rədd edildi)" while not approved. */
    const accountRole = (u: User) => {
      const state = (s?: ApprovalState) =>
        s === "pending" ? ` (${t.accountTypes.statusPending})` : s === "rejected" ? ` (${t.accountTypes.statusRejected})` : "";
      const parts = [
        u.roles?.includes("admin") ? t.userRole.admin : null,
        u.is_tractor_owner ? t.adminTractor.owner + state(u.owner_status) : null,
        u.is_operator ? t.adminTractor.operator + state(u.operator_status) : null,
      ].filter(Boolean);
      // Admins are staff: "Fermer" alone would misdescribe them.
      return parts.length ? parts.join(", ") : t.simple.roleFarmer;
    };
    const res = await adminListUsers({ ...ALL, status: filters.status, q: filters.q });
    const rows = pickArray(res);
    return {
      title: t.admin.users.title,
      filename: "users",
      total: totalOf(res, rows.length),
      headers: [
        t.admin.users.tUser,
        ex.email,
        ex.phone,
        t.admin.users.tAccountRole,
        t.admin.users.tRegion,
        t.admin.users.tJoined,
        t.admin.users.tStatus,
      ],
      rows: rows.map((u) => [
        u.name,
        u.email ?? DASH,
        u.phone ?? DASH,
        accountRole(u),
        [u.region_label ?? u.region, u.country ? u.country.toUpperCase() : null].filter(Boolean).join(" · ") || DASH,
        fmtDateTime(u.created_at, locale),
        u.is_active === false ? t.admin.users.suspended : t.admin.users.active,
      ]),
    };
  }

  if (type === "bookings") {
    const res = await adminListBookings({
      ...ALL,
      status: filters.status,
      q: filters.q,
      attention: filters.attention ? 1 : undefined,
    });
    const rows = pickArray(res);
    return {
      title: t.admin.bookings.title,
      filename: "bookings",
      total: totalOf(res, rows.length),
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
        ((v) => (v != null ? fmtMoney(v, b.currency, locale) : DASH))(b.final_price ?? b.agreed_price ?? b.offered_total ?? b.quoted_price),
        b.scheduled_for ? fmtDateTime(b.scheduled_for, locale) : DASH,
      ]),
    };
  }

  if (type === "listings") {
    // Match the moderation tab the admin is looking at.
    const res = await adminListListings(filters.status ?? "all", { ...ALL, q: filters.q });
    const rows = pickArray(res);
    return {
      title: t.nav.moderation,
      filename: "listings",
      total: totalOf(res, rows.length),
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
  const res = await adminListPayments({ ...ALL, status: filters.status, q: filters.q });
  const rows = pickArray(res);
  return {
    title: t.admin.payments.title,
    filename: "payments",
    total: totalOf(res, rows.length),
    headers: [
      t.admin.payments.tPayment,
      t.admin.payments.tBooking,
      t.admin.payments.tMethod,
      t.admin.payments.tStatus,
      t.admin.payments.tAmount,
      t.admin.payments.tCreated,
    ],
    rows: rows.map((p) => [
      p.reference ?? p.id,
      p.booking?.reference ?? p.booking_id ?? DASH,
      tPaymentMethod(t, p.method),
      tStatus(t, p.status),
      fmtMoney(p.amount, p.currency, locale),
      fmtDateTime(p.created_at, locale),
    ]),
  };
}

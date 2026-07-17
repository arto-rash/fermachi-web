import Link from "next/link";
import { Card, CardHeader, Stat, StatusBadge, Chevron, Icon } from "@/components/ui";
import { DonutChart, type DonutSegment } from "@/components/DonutChart";
import {
  adminListBookings,
  adminListPayments,
  adminListUsers,
  adminStats,
  pickArray,
} from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtCompactMoney, fmtMoney, fmtDateTime, fmtLongDate } from "@/lib/format";
import { tService, tStatus, tListingType, tSector } from "@/lib/i18n";
import type { AdminStats } from "@/lib/api-types";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  await requireRole("admin");
  const [t, locale, statsRaw, bookingsRes, paymentsRes, usersRes] = await Promise.all([
    getT(),
    getLocale(),
    adminStats().catch(() => null),
    adminListBookings().catch(() => ({ data: [] })),
    adminListPayments().catch(() => ({ data: [] })),
    adminListUsers().catch(() => ({ data: [] })),
  ]);
  const stats: AdminStats | null = statsRaw;
  const bookings = pickArray(bookingsRes);
  const payments = pickArray(paymentsRes);
  const users = pickArray(usersRes);

  const totalUsers = stats?.users?.total ?? users.length;
  const totalBookings = stats?.bookings?.total ?? bookings.length;
  const totalRevenue =
    stats?.payments?.completed_total ??
    bookings
      .filter((b) => b.status === "completed")
      .reduce((s, b) => s + (b.final_price ?? b.quoted_price ?? 0), 0);
  const activeBookings =
    stats?.bookings?.in_progress ??
    bookings.filter((b) => ["accepted", "in_progress"].includes(b.status)).length;
  const currency = bookings.find((b) => b.currency)?.currency;

  const recent = bookings
    .slice()
    .sort((a, b) => +new Date(b.requested_at) - +new Date(a.requested_at))
    .slice(0, 8);

  const heldPayments =
    stats?.payments?.pending_total ??
    payments
      .filter((p) => p.status === "held" || p.status === "pending")
      .reduce((s, p) => s + (p.amount ?? 0), 0);

  const pending = stats?.listings?.pending_approval ?? 0;

  // ---- Donut chart data (from cached /admin/stats) ----
  const b = stats?.bookings;
  const ch = t.admin.overview.charts;
  const statusSegments: DonutSegment[] = [
    { label: tStatus(t, "pending"), value: b?.pending ?? 0, color: "#f0a92e" },
    { label: tStatus(t, "accepted"), value: b?.accepted ?? 0, color: "#2f9ed6" },
    { label: tStatus(t, "in_progress"), value: b?.in_progress ?? 0, color: "#1f6b3a" },
    { label: tStatus(t, "completed"), value: b?.completed ?? 0, color: "#9aa394" },
    { label: tStatus(t, "cancelled"), value: b?.cancelled ?? 0, color: "#c0392b" },
  ];
  const typeColors: Record<string, string> = { rental: "#1f6b3a", service: "#199e7e", goods: "#f0a92e" };
  const typeSegments: DonutSegment[] = Object.entries(stats?.listings?.by_type ?? {}).map(([k, v]) => ({
    label: tListingType(t, k),
    value: v,
    color: typeColors[k] ?? "#9aa394",
  }));
  const kindColors: Record<string, string> = { booking: "#1f6b3a", order: "#f0a92e" };
  const kindLabels: Record<string, string> = { booking: ch.kindBooking, order: ch.kindOrder };
  const kindSegments: DonutSegment[] = Object.entries(stats?.bookings?.by_kind ?? {}).map(([k, v]) => ({
    label: kindLabels[k] ?? k,
    value: v,
    color: kindColors[k] ?? "#9aa394",
  }));
  // Which type of farming is most/least used, by number of farms (#).
  const sectorPalette = ["#1f6b3a", "#199e7e", "#f0a92e", "#2f9ed6", "#c0392b", "#8e44ad", "#16a085", "#d35400", "#2c3e50", "#7f8c8d", "#27ae60", "#e67e22", "#2980b9"];
  const sectorSegments: DonutSegment[] = (stats?.sectors ?? [])
    .filter((s) => s.farms > 0)
    .map((s, i) => ({ label: tSector(t, s.slug, s.name), value: s.farms, color: sectorPalette[i % sectorPalette.length] }));

  return (
    <div>
      <div className="hero-panel glow-primary rounded-3xl p-6 sm:p-7 mb-6 animate-rise">
        <div className="relative flex items-center justify-between gap-4 flex-wrap">
          <div>
            <div className="text-xs uppercase tracking-wider opacity-80">
              {fmtLongDate(new Date(), locale, true)}
            </div>
            <h1 className="text-[26px] sm:text-3xl font-bold mt-1.5 flex items-center gap-2.5">
              {t.admin.overview.title}
              <span className="animate-float inline-block text-[var(--primary)]"><Icon name="seedling" size={24} /></span>
            </h1>
          </div>
          {pending > 0 && (
            <Link
              href="/admin/listings"
              className="glass-strong press rounded-2xl px-4 py-2.5 flex items-center gap-3 text-[var(--foreground)] no-underline"
            >
              <span className="tile tile-gold w-10 h-10 text-lg">⏳</span>
              <span>
                <span className="block text-xl font-bold leading-none">{pending}</span>
                <span className="block text-xs text-[var(--muted)] mt-0.5">{t.nav.moderation}</span>
              </span>
            </Link>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label={t.admin.overview.totalUsers} value={totalUsers} />
        <Stat
          label={t.admin.overview.totalBookings}
          value={totalBookings}
          hint={t.admin.overview.activeHint(activeBookings)}
        />
        <Stat label={t.admin.overview.gmv} value={fmtCompactMoney(totalRevenue, currency, locale)} />
        <Stat label={t.admin.overview.inEscrow} value={fmtMoney(heldPayments, currency, locale)} />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <DonutChart title={ch.bookingsByStatus} segments={statusSegments} emptyLabel={ch.empty} />
        <DonutChart title={ch.listingsByType} segments={typeSegments} emptyLabel={ch.empty} />
        <DonutChart title={ch.bookingsByKind} segments={kindSegments} emptyLabel={ch.empty} />
        <DonutChart title={ch.sectors} segments={sectorSegments} emptyLabel={ch.empty} />
      </div>

      <Card>
        <CardHeader
          title={t.admin.overview.recent}
          action={
            <Link href="/admin/bookings" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] font-medium">
              {t.admin.overview.all} <Chevron dir="right" size={13} />
            </Link>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.overview.tBooking}</th>
                <th className="px-4 py-3 font-medium">{t.admin.overview.tFarmer}</th>
                <th className="px-4 py-3 font-medium">{t.admin.overview.tService}</th>
                <th className="px-4 py-3 font-medium">{t.admin.overview.tCreated}</th>
                <th className="px-4 py-3 font-medium">{t.admin.overview.tStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.admin.overview.tTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {recent.map((b) => (
                <tr key={b.id}>
                  <td className="px-4 py-3 font-mono text-xs">{b.reference}</td>
                  <td className="px-4 py-3 text-xs">{b.customer.name}</td>
                  <td className="px-4 py-3 text-xs">
                    {tService(t, b.category?.slug, b.category?.name)}
                  </td>
                  <td className="px-4 py-3 text-xs">{fmtDateTime(b.requested_at, locale)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {fmtMoney(b.final_price ?? b.quoted_price ?? 0, b.currency, locale)}
                  </td>
                </tr>
              ))}
              {recent.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.admin.overview.noBookings}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

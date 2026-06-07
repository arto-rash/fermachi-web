import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge } from "@/components/ui";
import {
  adminListBookings,
  adminListPayments,
  adminListUsers,
  adminStats,
  pickArray,
} from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtCompactMoney, fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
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

  return (
    <div>
      <PageHeader
        title={t.admin.overview.title}
        subtitle={new Date().toLocaleDateString(locale === "az" ? "az-AZ" : "en-GB", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      />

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

      <Card>
        <CardHeader
          title={t.admin.overview.recent}
          action={
            <Link href="/admin/bookings" className="text-sm text-[var(--primary)] font-medium">
              {t.admin.overview.all} →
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

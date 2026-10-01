import { PageHeader } from "@/components/AppShell";
import { ExportMenu } from "@/components/ExportMenu";
import { Pagination } from "@/components/Pagination";
import { Card, Stat, StatusBadge } from "@/components/ui";
import { adminListBookings, adminStats, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminBookings({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireRole("admin");
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, locale, res, stats] = await Promise.all([
    getT(),
    getLocale(),
    adminListBookings({ page, per_page: PAGE_SIZE }),
    adminStats().catch(() => null),
  ]);
  const bookings = pickArray(res).sort(
    (a, b) => +new Date(b.requested_at) - +new Date(a.requested_at),
  );

  // Aggregate cards from cached /admin/stats (correct across all pages); fall
  // back to this-page figures when stats is unavailable.
  const total = stats?.bookings?.total ?? res.meta.total;
  const active = stats?.bookings
    ? (stats.bookings.accepted ?? 0) + (stats.bookings.in_progress ?? 0)
    : bookings.filter((b) => ["accepted", "in_progress"].includes(b.status)).length;
  const cancelled = stats?.bookings?.cancelled ?? bookings.filter((b) => b.status === "cancelled").length;
  const gmv = stats?.payments?.completed_total ?? bookings.reduce((s, b) => s + (b.final_price ?? b.quoted_price ?? 0), 0);
  const currency = bookings.find((b) => b.currency)?.currency;

  return (
    <div>
      <PageHeader
        title={t.admin.bookings.title}
        subtitle={t.admin.bookings.summary(total, active)}
        actions={<ExportMenu type="bookings" />}
      />

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Stat label={t.admin.bookings.total} value={total} />
        <Stat label={t.admin.bookings.activeLabel} value={active} />
        <Stat label={t.admin.bookings.cancelled} value={cancelled} />
        <Stat label={t.admin.bookings.gmv} value={fmtMoney(gmv, currency, locale)} />
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tBooking}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tFarmer}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tTractorOwner}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tService}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tQuantity}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tScheduled}</th>
                <th className="px-4 py-3 font-medium">{t.admin.bookings.tStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.admin.bookings.tTotal}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-[var(--background)]">
                  <td className="px-4 py-3 font-mono text-xs">{b.reference}</td>
                  <td className="px-4 py-3 text-xs">{b.customer.name}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{b.listing?.title ?? "–"}</div>
                    <div className="text-xs text-[var(--muted)]">{b.provider?.name ?? "–"}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {tService(t, b.category?.slug, b.category?.name)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    {b.quantity != null
                      ? `${b.quantity}${b.listing?.unit ? ` ${b.listing.unit}` : ""}`
                      : b.estimated_hectares != null
                        ? `${b.estimated_hectares} ha`
                        : "–"}
                  </td>
                  <td className="px-4 py-3 text-xs">{fmtDateTime(b.scheduled_for, locale)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {fmtMoney(b.final_price ?? b.quoted_price ?? 0, b.currency, locale)}
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.admin.overview.noBookings}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          meta={res.meta}
          basePath="/admin/bookings"
          labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
        />
      </Card>
    </div>
  );
}

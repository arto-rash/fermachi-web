import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, StatusBadge } from "@/components/ui";
import { listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function FarmerBookings() {
  await requireUser();
  const [t, locale, res] = await Promise.all([getT(), getLocale(), listBookings()]);
  const bookings = pickArray(res).sort(
    (a, b) =>
      (b.scheduled_for ? +new Date(b.scheduled_for) : 0) -
      (a.scheduled_for ? +new Date(a.scheduled_for) : 0),
  );

  return (
    <div>
      <PageHeader
        title={t.farmer.bookings.title}
        subtitle={t.farmer.bookings.subtitleN(bookings.length)}
        actions={
          <Link href="/farmer/book" className="btn btn-primary">
            {t.farmer.dashboard.newBooking}
          </Link>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableRef}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableServiceField}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableTractor}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableScheduled}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.farmer.bookings.tableTotal}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-[#f6f8f3]">
                  <td className="px-4 py-3 font-mono text-xs">{b.reference}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium">
                      {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {b.farm?.name ?? "—"}
                      {b.estimated_hectares ? ` · ${b.estimated_hectares} ${t.common.hectares}` : ""}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {b.listing ? (
                      <>
                        <div className="font-medium">{b.listing.title}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {b.provider?.name ?? t.farmer.bookings.operatorPending}
                        </div>
                      </>
                    ) : (
                      <span className="text-[var(--muted)]">{t.farmer.bookings.awaitingOwner}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs">{fmtDateTime(b.scheduled_for, locale)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">
                    {fmtMoney(b.final_price ?? b.quoted_price ?? 0, b.currency, locale)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/farmer/bookings/${b.id}`}
                      className="text-[var(--primary)] font-medium text-sm"
                    >
                      {t.common.open} →
                    </Link>
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.farmer.bookings.emptyHint}{" "}
                    <Link href="/farmer/book" className="text-[var(--primary)] font-medium">
                      {t.farmer.bookings.bookOne} →
                    </Link>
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

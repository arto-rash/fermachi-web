import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, StatusBadge, Avatar } from "@/components/ui";
import { listBookings, listConversations, listProviderListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { BookingRowActions } from "./BookingRowActions";
import type { User } from "@/lib/api-types";

export const dynamic = "force-dynamic";

export default async function OwnerBookings() {
  await requireUser();
  const [t, locale, bookingsRes, listingsRes, conversationsRes] = await Promise.all([
    getT(),
    getLocale(),
    listBookings(),
    listProviderListings(),
    listConversations().catch(() => ({ data: [] })),
  ]);
  // Resolve each booking's chat thread (created server-side on accept/claim).
  const convoByBooking = new Map<number, number>();
  for (const c of pickArray(conversationsRes)) {
    if (c.booking_id != null) convoByBooking.set(c.booking_id, c.id);
  }
  const bookings = pickArray(bookingsRes).sort(
    (a, b) =>
      (b.scheduled_for ? +new Date(b.scheduled_for) : 0) -
      (a.scheduled_for ? +new Date(a.scheduled_for) : 0),
  );
  // Operators the provider can assign – derived from their listings.
  const operatorMap = new Map<number, User>();
  for (const l of pickArray(listingsRes)) {
    if (l.operator) operatorMap.set(l.operator.id, l.operator);
  }
  const operators = Array.from(operatorMap.values());

  const groups = {
    [t.owner.bookings.groupNeedsAction]: bookings.filter((b) => b.status === "pending"),
    [t.owner.bookings.groupActiveToday]: bookings.filter((b) => b.status === "in_progress"),
    [t.owner.bookings.groupAccepted]: bookings.filter((b) => b.status === "accepted"),
    [t.owner.bookings.groupPast]: bookings.filter((b) =>
      ["completed", "cancelled", "declined"].includes(b.status),
    ),
  };

  return (
    <div>
      <PageHeader
        title={t.owner.bookings.title}
        subtitle={t.owner.bookings.countN(bookings.length)}
      />

      <div className="space-y-6">
        {Object.entries(groups).map(([label, list]) => (
          <Card key={label}>
            <CardHeader title={label} subtitle={`${list.length}`} />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
                  <tr>
                    <th className="px-4 py-3 font-medium">{t.owner.bookings.tFarmer}</th>
                    <th className="px-4 py-3 font-medium">{t.owner.bookings.tServiceField}</th>
                    <th className="px-4 py-3 font-medium">{t.owner.bookings.tTractorOp}</th>
                    <th className="px-4 py-3 font-medium">{t.owner.bookings.tScheduled}</th>
                    <th className="px-4 py-3 font-medium">{t.owner.bookings.tStatus}</th>
                    <th className="px-4 py-3 font-medium text-right">{t.owner.bookings.tQuoted}</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {list.map((b) => (
                    <tr key={b.id} className="hover:bg-[#f6f8f3]">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={b.customer.name} color="#1f6b3a" size={28} />
                          <div>
                            <div className="font-medium">{b.customer.name}</div>
                            <div className="text-xs text-[var(--muted)]">{b.customer.phone ?? "–"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">
                          {tService(t, b.category?.slug, b.category?.name)}
                        </div>
                        <div className="text-xs text-[var(--muted)]">
                          {b.farm?.name ?? "–"}
                          {b.estimated_hectares
                            ? ` · ${b.estimated_hectares} ${t.common.hectares}`
                            : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{b.listing?.title ?? "–"}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {b.operator?.name ?? "–"}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{fmtDateTime(b.scheduled_for, locale)}</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.status} />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {fmtMoney(b.quoted_price ?? 0, b.currency, locale)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={
                              convoByBooking.has(b.id)
                                ? `/messages/${convoByBooking.get(b.id)}`
                                : "/messages"
                            }
                            className="btn btn-ghost btn-sm"
                          >
                            {t.common.message}
                          </Link>
                          <BookingRowActions booking={b} operators={operators} />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-sm text-[var(--muted)]">
                        {t.common.nothingHere}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

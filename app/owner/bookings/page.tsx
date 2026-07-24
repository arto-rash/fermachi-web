import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, StatusBadge, Avatar } from "@/components/ui";
import { listBookings, listConversations, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { BookingRowActions } from "./BookingRowActions";

export const dynamic = "force-dynamic";

/** A labelled field inside a booking card. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] uppercase tracking-wide text-[var(--muted)]">{label}</div>
      {children}
    </div>
  );
}

export default async function OwnerBookings() {
  await requireUser();
  const [t, locale, bookingsRes, conversationsRes] = await Promise.all([
    getT(),
    getLocale(),
    listBookings(),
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
            {/* Card rows (not a data table) so incoming sales read the same on a
                phone as the buyer orders list and the mobile app. */}
            {list.length === 0 ? (
              <div className="p-6 text-center text-sm text-[var(--muted)]">
                {t.common.nothingHere}
              </div>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {list.map((b) => (
                  <div key={b.id} className="p-4 sm:px-5 hover:bg-[#f6f8f3]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Avatar name={b.customer.name} color="#1f6b3a" size={34} />
                        <div className="min-w-0">
                          <div className="truncate font-semibold">{b.customer.name}</div>
                          <div className="truncate text-xs text-[var(--muted)]">
                            {b.customer.phone ?? "–"}
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={b.status} />
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                      <Field label={t.owner.bookings.tServiceField}>
                        <div className="truncate font-medium">
                          {tService(t, b.category?.slug, b.category?.name)}
                        </div>
                        <div className="truncate text-xs text-[var(--muted)]">
                          {b.farm?.name ?? "–"}
                          {b.estimated_hectares
                            ? ` · ${b.estimated_hectares} ${t.common.hectares}`
                            : ""}
                        </div>
                      </Field>
                      <Field label={t.owner.bookings.tTractorOp}>
                        <div className="truncate font-medium">{b.listing?.title ?? "–"}</div>
                      </Field>
                      <Field label={t.owner.bookings.tScheduled}>
                        <div className="text-sm">{fmtDateTime(b.scheduled_for, locale)}</div>
                      </Field>
                      <Field label={t.owner.bookings.tQuoted}>
                        <div className="font-semibold">
                          {fmtMoney(b.quoted_price ?? 0, b.currency, locale)}
                        </div>
                      </Field>
                    </div>

                    <div className="mt-3 flex items-center justify-end gap-1.5">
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
                      <BookingRowActions booking={b} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

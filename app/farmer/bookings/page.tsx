import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { BookingsList } from "./BookingsList";

export const dynamic = "force-dynamic";

export default async function FarmerBookings() {
  const user = await requireUser();
  const [t, res] = await Promise.all([getT(), listBookings()]);
  const bookings = pickArray(res).sort(
    (a, b) =>
      (b.scheduled_for ? +new Date(b.scheduled_for) : +new Date(b.requested_at)) -
      (a.scheduled_for ? +new Date(a.scheduled_for) : +new Date(a.requested_at)),
  );

  return (
    <div>
      <PageHeader
        title={t.farmer.bookings.title}
        subtitle={t.farmer.bookings.subtitleN(bookings.length)}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/owner/requests" className="btn btn-outline">
              {t.nav.openRequests}
            </Link>
            <Link href="/farmer/book" className="btn btn-primary">
              {t.farmer.dashboard.newBooking}
            </Link>
          </div>
        }
      />

      <BookingsList bookings={bookings} meId={user.id} />
    </div>
  );
}

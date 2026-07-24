import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Pagination } from "@/components/Pagination";
import { listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { PAGE_SIZE, toPage } from "@/lib/pagination";
import { BookingsList } from "./BookingsList";

export const dynamic = "force-dynamic";

export default async function FarmerBookings({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const user = await requireUser();
  const { page: pageParam } = await searchParams;
  const page = toPage(pageParam);
  const [t, res] = await Promise.all([getT(), listBookings({ page, per_page: PAGE_SIZE })]);
  const bookings = pickArray(res).sort(
    (a, b) =>
      (b.scheduled_for ? +new Date(b.scheduled_for) : +new Date(b.requested_at)) -
      (a.scheduled_for ? +new Date(a.scheduled_for) : +new Date(a.requested_at)),
  );

  return (
    <div>
      <PageHeader
        title={t.farmer.bookings.title}
        subtitle={t.farmer.bookings.subtitleN(res.meta.total)}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/farmer/requests" className="btn btn-outline">
              {t.nav.openRequests}
            </Link>
            <Link href="/farmer/book" className="btn btn-primary">
              {t.farmer.dashboard.newBooking}
            </Link>
          </div>
        }
      />

      <BookingsList bookings={bookings} meId={user.id} />
      <Pagination
        meta={res.meta}
        basePath="/farmer/bookings"
        labels={{ prev: t.pagination.prev, next: t.pagination.next, summary: t.pagination.summary }}
      />
    </div>
  );
}

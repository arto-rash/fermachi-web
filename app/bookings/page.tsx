import { PageHeader } from "@/components/AppShell";
import { Fab } from "@/components/Fab";
import { listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { BookingsList } from "./BookingsList";

export const dynamic = "force-dynamic";

/** Sifarişlərim, as in the app: one list for both sides of the market, the
 *  orders that need your move first, more loading as you scroll. */
export default async function FarmerBookings() {
  const user = await requireUser();
  const [t, res] = await Promise.all([getT(), listBookings({ page: 1, per_page: 20 })]);

  return (
    /* Room for the FAB so it never sits on top of the last card. */
    <div className="pb-16 lg:pb-0">
      <PageHeader title={t.farmer.bookings.title} />
      <BookingsList
        bookings={pickArray(res)}
        initialMeta={res.meta}
        meId={user.id}
        roles={[...(user.is_tractor_owner ? (["provider"] as const) : []), ...(user.is_operator ? (["operator"] as const) : [])]}
      />
      <Fab href="/book" label={t.home.placeAnOrder} />
    </div>
  );
}

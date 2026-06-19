import { PageHeader } from "@/components/AppShell";
import {
  listBookings,
  listCategories,
  searchListings,
  pickArray,
} from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";
import { HomeTabs } from "./HomeTabs";

export const dynamic = "force-dynamic";

// Home ("Əsas") – mirrors the mobile app's home screen: a Buy / Sell context
// toggle over the same cards and lists, rather than a separate dashboard UI.
export default async function MemberDashboard() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const [bookingsRes, listingsRes, categories] = await Promise.all([
    listBookings(),
    searchListings({ per_page: 20 }),
    listCategories(),
  ]);

  return (
    <div>
      <PageHeader
        title={`${t.farmer.dashboard.welcome}, ${user.name.split(" ")[0]}`}
        subtitle={t.farmer.dashboard.blurb}
      />
      <HomeTabs
        meId={user.id}
        bookings={pickArray(bookingsRes)}
        listings={pickArray(listingsRes)}
        categories={categories}
      />
    </div>
  );
}

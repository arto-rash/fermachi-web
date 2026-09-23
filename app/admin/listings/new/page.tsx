import { PageHeader } from "@/components/AppShell";
import { AdminListingForm } from "./AdminListingForm";
import { getT } from "@/lib/locale";
import { adminListUsers, listAuctionEvents, listCategories, listCities, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";

export const dynamic = "force-dynamic";

/** Staff posting stock: Fermachi's own, or a member's taken by phone. */
export default async function AdminNewListingPage() {
  await requireRole("admin");

  const [t, categories, salesRes, membersRes, cities] = await Promise.all([
    getT(),
    listCategories(),
    // Sales a lot can be filed into. Best-effort: without them a lot just runs
    // on its own clock.
    listAuctionEvents({ status: "open", per_page: 20 }).catch(() => null),
    // Who an admin may post on behalf of. A long list is fine in a select;
    // most stock goes up under Fermachi anyway.
    adminListUsers({ per_page: 200 }).catch(() => null),
    listCities().catch(() => []),
  ]);

  return (
    <div>
      <PageHeader title={t.auction.form.createTitle} subtitle={t.auction.form.createSubtitle} />
      <AdminListingForm
        categories={categories}
        cities={cities}
        sales={salesRes?.data ?? []}
        members={membersRes ? pickArray(membersRes) : []}
      />
    </div>
  );
}

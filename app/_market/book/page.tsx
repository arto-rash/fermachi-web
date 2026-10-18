import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { OrderWizard } from "./OrderWizard";
import { getTractorCatalog, listCategories, listFarms, searchListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function BookListing({
  searchParams,
}: {
  searchParams: Promise<{ listing_id?: string; request?: string }>;
}) {
  const user = await requireUser();
  // Admins can browse but not order (also enforced server-side).
  if (user.roles.includes("admin")) redirect("/?browse=1");
  const t = await getT();

  const { listing_id, request } = await searchParams;
  const [categories, farmsRes, listingsRes, tractorOpen] = await Promise.all([
    listCategories(),
    listFarms(),
    searchListings({ per_page: 50 }),
    // Tractor work moves to its own order once that side is open.
    getTractorCatalog().then((c) => c.enabled).catch(() => false),
  ]);
  const farms = pickArray(farmsRes);
  const listings = pickArray(listingsRes);
  // Arriving from a Discover card preselects that listing.
  const initialListingId = listing_id ? Number(listing_id) : null;

  return (
    <div>
      <PageHeader title={t.nav.placeOrder} />
      <OrderWizard
        farms={farms}
        categories={categories}
        tractorOpen={tractorOpen}
        listings={listings}
        initialListingId={initialListingId}
        defaultRequest={request === "1" || request === "true"}
      />
    </div>
  );
}

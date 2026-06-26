import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { BookTabs } from "./BookTabs";
import { listCategories, listFarms, searchListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function BookListing({
  searchParams,
}: {
  searchParams: Promise<{ listing_id?: string }>;
}) {
  const user = await requireUser();
  // Admins can browse but not order (also enforced server-side).
  if (user.roles.includes("admin")) redirect("/marketplace");
  const t = await getT();
  const { listing_id } = await searchParams;
  const [categories, farmsRes, listingsRes] = await Promise.all([
    listCategories(),
    listFarms(),
    searchListings({ per_page: 50 }),
  ]);
  const farms = pickArray(farmsRes);
  const listings = pickArray(listingsRes);
  // Arriving from a Discover card preselects that listing.
  const initialListingId = listing_id ? Number(listing_id) : null;

  return (
    <div>
      <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.subtitle} />
      <BookTabs
        farms={farms}
        categories={categories}
        listings={listings}
        initialListingId={initialListingId}
      />
    </div>
  );
}

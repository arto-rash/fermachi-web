import { PageHeader } from "@/components/AppShell";
import { BookTabs } from "./BookTabs";
import { listCategories, listFarms, searchListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function BookListing() {
  await requireUser();
  const t = await getT();
  const [categories, farmsRes, listingsRes] = await Promise.all([
    listCategories(),
    listFarms(),
    searchListings({ per_page: 50 }),
  ]);
  const farms = pickArray(farmsRes);
  const listings = pickArray(listingsRes);

  return (
    <div>
      <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.subtitle} />
      <BookTabs farms={farms} categories={categories} listings={listings} />
    </div>
  );
}

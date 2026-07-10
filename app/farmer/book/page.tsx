import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { VerifyGate } from "@/components/VerifyGate";
import { BookTabs } from "./BookTabs";
import { listCategories, listFarms, searchListings, pickArray } from "@/lib/services";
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
  if (user.roles.includes("admin")) redirect("/marketplace");
  const t = await getT();

  // Ordering is gated on a confirmed email (the API rejects it too).
  if (user.email_verified === false) {
    return (
      <div>
        <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.subtitle} />
        <VerifyGate email={user.email} />
      </div>
    );
  }
  const { listing_id, request } = await searchParams;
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
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/marketplace" className="hover:text-[var(--foreground)]">
          ← {t.listingView.back}
        </Link>
      </div>
      <PageHeader title={t.farmer.book.title} subtitle={t.farmer.book.subtitle} />
      <BookTabs
        farms={farms}
        categories={categories}
        listings={listings}
        initialListingId={initialListingId}
        defaultRequest={request === "1" || request === "true"}
      />
    </div>
  );
}

import type { Metadata } from "next";
import { AppShell } from "@/components/AppShell";
import { MarketplaceHome } from "@/app/_market/marketplace/MarketplaceHome";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Filter chips add ?type=..., which serve the same shelf under a different
// URL. One canonical keeps them from competing with each other.
export const metadata: Metadata = {
  title: "Bazar",
  alternates: { canonical: "/bazar" },
};

/** Bazar (the app's Bazar tab): the marketplace, public for guests too. */
export default async function Bazar({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; q?: string }>;
}) {
  const [user, { type, q }] = await Promise.all([getCurrentUser(), searchParams]);
  return (
    <AppShell section="member" user={user}>
      <MarketplaceHome type={type} q={q} />
    </AppShell>
  );
}

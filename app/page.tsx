import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { MarketplaceHome } from "@/app/marketplace/MarketplaceHome";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

// Filter chips add ?type=..., which serve the same shelf under a different
// URL. One canonical keeps them from competing with each other.
export const metadata: Metadata = {
  title: "Bazar",
  alternates: { canonical: "/" },
};

/**
 * The front door: the marketplace for guests and members alike (the app's
 * "/"). Admins land on their console, as in the app, unless they asked to
 * browse (?browse=1, their "Kəşf et" link).
 */
export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; browse?: string }>;
}) {
  const [user, { type, browse }] = await Promise.all([getCurrentUser(), searchParams]);
  if (user?.roles.includes("admin") && browse !== "1") redirect("/admin");
  return (
    <AppShell section="member" user={user}>
      <MarketplaceHome type={type} />
    </AppShell>
  );
}

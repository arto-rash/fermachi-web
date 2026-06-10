import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// Discover ("Kəşf et") — the open marketplace browse page, mirroring the
// mobile app's Discover tab. Lives in the unified member section.
export default async function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/session";

// Discover ("Kəşf et") – the open marketplace browse page, mirroring the
// mobile app's Discover tab. Public: a signed-out visitor gets the same shell
// in guest mode (sign-in/register in the top bar, actions routed to auth).
export default async function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

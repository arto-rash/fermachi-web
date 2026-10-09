import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/session";

// Hərrac – the public auction catalogue. Like the marketplace, a signed-out
// visitor gets the same shell in guest mode: browse and watch a lot close,
// with bidding routed through sign-in.
export default async function AuctionsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

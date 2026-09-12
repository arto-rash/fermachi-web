import { AppShell } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/session";

// The agrarian news section. Public like the marketplace: a signed-out visitor
// gets the same shell in guest mode.
export default async function NewsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

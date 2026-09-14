import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// The forecast is for the member's own land, so there is nothing here for a
// visitor without an account.
export default async function WeatherLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

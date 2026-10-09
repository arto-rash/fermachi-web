import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

/** The tractor side's own screens (owner company, operator profile, and later jobs). */
export default async function TractorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

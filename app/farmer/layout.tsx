import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/session";

export default async function FarmerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("farmer");
  return (
    <AppShell role="farmer" user={user}>
      {children}
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/session";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("owner");
  return (
    <AppShell role="owner" user={user}>
      {children}
    </AppShell>
  );
}

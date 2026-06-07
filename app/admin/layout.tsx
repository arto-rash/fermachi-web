import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/session";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("admin");
  return (
    <AppShell section="admin" user={user}>
      {children}
    </AppShell>
  );
}

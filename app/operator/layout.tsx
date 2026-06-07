import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/session";

export default async function OperatorLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole("operator");
  return (
    <AppShell section="operator" user={user}>
      {children}
    </AppShell>
  );
}

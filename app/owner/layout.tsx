import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

export default async function SellLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell section="owner" user={user}>
      {children}
    </AppShell>
  );
}

import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

export default async function BuyLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell section="farmer" user={user}>
      {children}
    </AppShell>
  );
}

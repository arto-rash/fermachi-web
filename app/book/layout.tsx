import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// A member page: signed-in only, inside the member shell.
export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return (
    <AppShell section="member" user={user}>
      {children}
    </AppShell>
  );
}

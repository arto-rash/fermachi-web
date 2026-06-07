import { AppShell } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// Chat lives outside the role areas so any member can reach it. We render it
// inside the shared shell using the "farmer" section — the buy/sell home every
// account has — so the chrome (sidebar, header, notifications) stays consistent.
export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  return (
    <AppShell section="farmer" user={user}>
      {children}
    </AppShell>
  );
}

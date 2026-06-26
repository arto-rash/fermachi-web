import { AppShell, type Section } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// Chat lives outside the role areas so anyone can reach it. We render it inside
// the shared shell, picking the section that matches the account's primary area
// (admin → admin, otherwise the unified member section) so the chrome (sidebar,
// header, notifications) stays consistent with where they came from.
export default async function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const section: Section = user.roles.includes("admin") ? "admin" : "member";
  return (
    <AppShell section={section} user={user}>
      {children}
    </AppShell>
  );
}

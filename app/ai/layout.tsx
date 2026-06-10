import { AppShell, type Section } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// FermachiAI lives outside the role areas so any member can reach it. We render
// it inside the shared shell, picking the section that matches the account's
// primary area so the chrome (sidebar, header) stays consistent.
export default async function AiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  const section: Section = user.roles.includes("admin")
    ? "admin"
    : user.roles.includes("operator")
    ? "operator"
    : "member";
  return (
    <AppShell section={section} user={user}>
      {children}
    </AppShell>
  );
}

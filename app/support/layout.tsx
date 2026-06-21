import { AppShell, type Section } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// Support sits outside the role sections (any member can reach it). Render it in
// the shared shell using the section that matches the account's primary area.
export default async function SupportLayout({ children }: { children: React.ReactNode }) {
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

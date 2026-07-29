import { AppShell, type Section } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/session";

// FermachiAI lives outside the role areas so any member can reach it. We render
// it inside the shared shell, picking the section that matches the account's
// primary area so the chrome (sidebar, header) stays consistent.
export default async function AiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Guests see a preview of the assistant (app/ai/page.tsx), so this layout
  // must render for them too.
  const user = await getCurrentUser();
  const section: Section = user?.roles.includes("admin") ? "admin" : "member";
  return (
    <AppShell section={section} user={user}>
      {children}
    </AppShell>
  );
}

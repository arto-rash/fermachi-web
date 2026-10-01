import { AppShell, type Section } from "@/components/AppShell";
import { requireUser } from "@/lib/session";

// Notifications, like chat, live outside the role areas so anyone can reach them.
export default async function NotificationsLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const section: Section = user.roles.includes("admin") ? "admin" : "member";
  return (
    <AppShell section={section} user={user}>
      {children}
    </AppShell>
  );
}

import { AppShell, type Section } from "@/components/AppShell";
import { getCurrentUser } from "@/lib/session";

// Support sits outside the role sections (any member can reach it). Public too:
// the app stores need a support page anyone can open, so a guest sees how to
// reach us (the chat needs an account).
export default async function SupportLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const section: Section = user?.roles.includes("admin") ? "admin" : "member";
  return (
    <AppShell section={section} user={user}>
      {children}
    </AppShell>
  );
}

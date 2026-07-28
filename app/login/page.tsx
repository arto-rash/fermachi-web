import { LoginForm } from "./LoginForm";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(homeForRoles(user.roles));
  // Registration used to live here behind ?mode=register; it has its own page now.
  const sp = await searchParams;
  if (sp.mode === "register") redirect("/register");
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { safeNext, type GuestReason } from "@/lib/guest";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: the `?next=` parameter turns one screen into a URL per destination.
  robots: { index: false, follow: true },
};

const REASONS: GuestReason[] = ["order", "request", "sell", "message", "ai", "account", "bid"];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; next?: string; reason?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getCurrentUser();
  // Already signed in: honour the return-to, else their role's home.
  if (user) redirect(next ?? homeForRoles(user.roles));
  // Registration used to live here behind ?mode=register; it has its own page now.
  if (sp.mode === "register") {
    const qs = new URLSearchParams();
    if (next) qs.set("next", next);
    if (sp.reason) qs.set("reason", sp.reason);
    redirect(qs.toString() ? `/register?${qs}` : "/register");
  }
  const reason = REASONS.includes(sp.reason as GuestReason) ? (sp.reason as GuestReason) : undefined;

  return (
    <AuthShell>
      <LoginForm next={next} reason={reason} />
    </AuthShell>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { HomeLanding } from "@/app/HomeLanding";
import { getCurrentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * The front door (the app's Əsas tab), by role: see HomeLanding. Admins land
 * on their console, as in the app.
 * MARKET (disabled): old shelf links (?type=…, ?browse=1) opened Bazar; they
 * now just show Əsas.
 */
export default async function Home() {
  const user = await getCurrentUser();
  if (user?.roles.includes("admin")) redirect("/admin");
  return (
    <AppShell section="member" user={user}>
      <HomeLanding user={user} />
    </AppShell>
  );
}

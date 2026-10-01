import type { Metadata } from "next";
import { RegisterWizard } from "./RegisterWizard";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { safeNext, type GuestReason } from "@/lib/guest";
import { listCategories, listSectors } from "@/lib/services";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: the `?next=` parameter turns one screen into a URL per destination.
  robots: { index: false, follow: true },
};

const REASONS: GuestReason[] = ["order", "request", "sell", "message", "ai", "account"];

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  const user = await getCurrentUser();
  if (user) redirect(next ?? homeForRoles(user.roles));
  const reason = REASONS.includes(sp.reason as GuestReason) ? (sp.reason as GuestReason) : undefined;
  // The wizard picks sectors (farmers) and product categories (suppliers); both
  // are reference data, so a fetch failure must not block signing up.
  const [sectors, goodsCategories] = await Promise.all([
    listSectors().catch(() => []),
    listCategories("goods").catch(() => []),
  ]);
  return (
    <AuthShell hero={false}>
      <RegisterWizard sectors={sectors} goodsCategories={goodsCategories} next={next} reason={reason} />
    </AuthShell>
  );
}

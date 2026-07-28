import { RegisterWizard } from "./RegisterWizard";
import { AuthShell } from "@/components/AuthShell";
import { getCurrentUser, homeForRoles } from "@/lib/session";
import { listCategories, listSectors } from "@/lib/services";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(homeForRoles(user.roles));
  // The wizard picks sectors (farmers) and product categories (suppliers); both
  // are reference data, so a fetch failure must not block signing up.
  const [sectors, goodsCategories] = await Promise.all([
    listSectors().catch(() => []),
    listCategories("goods").catch(() => []),
  ]);
  return (
    <AuthShell>
      <RegisterWizard sectors={sectors} goodsCategories={goodsCategories} />
    </AuthShell>
  );
}

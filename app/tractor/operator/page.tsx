import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { getOperatorProfile, listCategories } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { OperatorForm } from "./OperatorForm";

export const dynamic = "force-dynamic";

/** An operator's working profile; an admin checks the licence. */
export default async function OperatorSetupPage() {
  const [user, t, profile, types] = await Promise.all([
    requireUser(),
    getT(),
    getOperatorProfile().catch(() => null),
    listCategories("rental").catch(() => []),
  ]);
  return (
    <div className="mx-auto max-w-[560px]">
      <PageHeader title={t.operatorSetup.title} />
      <OperatorForm user={user} profile={profile} types={types} />
    </div>
  );
}

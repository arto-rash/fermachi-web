import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { getOperatorProfile } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { OwnerForm } from "./OwnerForm";

export const dynamic = "force-dynamic";

/** "Traktorum var": who stands behind the account, checked before offers open. */
export default async function OwnerSetupPage() {
  const [user, t, operator] = await Promise.all([requireUser(), getT(), getOperatorProfile().catch(() => null)]);
  return (
    <div className="mx-auto max-w-[560px]">
      <PageHeader title={t.ownerSetup.title} />
      <OwnerForm user={user} hasLicence={!!(operator?.licence_photo_url || operator?.has_licence_document)} />
    </div>
  );
}

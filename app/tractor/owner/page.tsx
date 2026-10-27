import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { getOperatorProfile } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { OwnerForm } from "./OwnerForm";

export const dynamic = "force-dynamic";

/** "Traktorum var": who stands behind the account, checked before offers open. */
export default async function OwnerSetupPage({ searchParams }: { searchParams: Promise<{ drives?: string }> }) {
  const [user, t, operator, { drives }] = await Promise.all([requireUser(), getT(), getOperatorProfile().catch(() => null), searchParams]);
  return (
    <div className="mx-auto max-w-[560px]">
      <PageHeader title={t.ownerSetup.title} />
      {/* ?drives=0|1: the answer to "Traktoru özün sürürsən?" at sign-up. */}
      <OwnerForm user={user} hasLicence={!!(operator?.licence_photo_url || operator?.has_licence_document)} licenceNumber={operator?.licence_number ?? ""} drivesDefault={drives === "0" ? false : drives === "1" ? true : undefined} />
    </div>
  );
}

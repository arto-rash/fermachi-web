import { PageHeader } from "@/components/AppShell";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { OwnerForm } from "./OwnerForm";

export const dynamic = "force-dynamic";

/** Becoming a Texnika sahibi: the company an admin checks before offers open. */
export default async function OwnerSetupPage() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  return (
    <div className="mx-auto max-w-[560px]">
      <PageHeader title={t.ownerSetup.title} />
      <OwnerForm user={user} />
    </div>
  );
}

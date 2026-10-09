import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { listOperatorInvites } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { InviteList } from "./InviteList";

export const dynamic = "force-dynamic";

/** Operator → "Dəvətlər": owners' invites to drive, live ones first. */
export default async function InvitesPage() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const approved = !!user.is_operator && user.operator_status === "approved";
  const invites = approved ? await listOperatorInvites() : [];
  return (
    <div className="mx-auto max-w-[720px]">
      <PageHeader title={t.tractorJob.invitesTitle} />
      {!approved ? (
        <Empty
          icon="time"
          title={t.tractorJob.notApprovedOperator}
          action={
            <Link href="/tractor/operator" className="btn btn-outline">
              {t.accountTypes.complete}
            </Link>
          }
        />
      ) : invites.length === 0 ? (
        <Empty icon="send" title={t.tractorJob.invitesEmpty} />
      ) : (
        <InviteList invites={invites} />
      )}
    </div>
  );
}

import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getOwnerPlanning } from "@/lib/services";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { Planning } from "./Planning";

export const dynamic = "force-dynamic";

/** Texnika sahibi → "Planlama": the year's demand near my tractors, their load, and what a hectare earns. */
export default async function PlanningPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const [user, t, { year }] = await Promise.all([requireUser(), getT(), searchParams]);
  const p = t.planning;
  if (!(user.is_tractor_owner && user.owner_status === "approved")) {
    return (
      <div>
        <PageHeader title={p.title} />
        <Empty
          icon="time"
          title={p.notApproved}
          action={
            <Link href="/tractor/owner" className="btn btn-outline">
              {t.accountTypes.complete}
            </Link>
          }
        />
      </div>
    );
  }
  const now = new Date().getFullYear();
  const y = Number(year);
  const plan = await getOwnerPlanning(y === now || y === now + 1 ? y : now);
  return (
    <div>
      <PageHeader title={p.title} />
      {plan.tractors.length === 0 ? (
        <Empty
          icon="tractor"
          title={p.noTractors}
          action={
            <Link href="/equipment" className="btn btn-outline">
              {t.nav.myEquipment}
            </Link>
          }
        />
      ) : (
        <Planning plan={plan} years={[now, now + 1]} />
      )}
    </div>
  );
}

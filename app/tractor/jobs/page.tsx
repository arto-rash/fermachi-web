import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getNearbyJobs, getTractorCatalog } from "@/lib/services";
import { MissedWorks } from "./MissedWorks";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { NearbyJobs } from "./NearbyJobs";

export const dynamic = "force-dynamic";

/** Texnika sahibi → "Yaxın işlər": open jobs my tractors can do. */
export default async function NearbyJobsPage({ searchParams }: { searchParams: Promise<{ work?: string }> }) {
  const [user, t, { work }] = await Promise.all([requireUser(), getT(), searchParams]);
  const approved = user.is_tractor_owner && user.owner_status === "approved";
  if (!approved) {
    return (
      <div>
        <PageHeader title={t.tractorJob.nearbyTitle} />
        <Empty
          icon="time"
          title={t.tractorJob.notApprovedOwner}
          action={
            <Link href="/tractor/owner" className="btn btn-outline">
              {t.accountTypes.complete}
            </Link>
          }
        />
      </div>
    );
  }
  const workId = work ? Number(work) : undefined;
  const [catalog, { jobs, missedWorks }] = await Promise.all([getTractorCatalog(), getNearbyJobs(workId ? { category_id: workId } : undefined)]);
  const canDrive = !!user.is_operator && user.operator_status === "approved";
  return (
    <div>
      {/* The page says its own title (E · Tarla); the bar keeps it for the back stack. */}
      <PageHeader title={t.tractorJob.nearbyTitle} />
      <NearbyJobs jobs={jobs} works={catalog.data} work={workId ?? null} canDrive={canDrive} drivesSelf={!!user.owner_profile?.drives_self} />
      {!workId && missedWorks.length > 0 && (
        <div className="mt-4">
          <MissedWorks works={missedWorks} text={t.simple.missedWorks} action={t.simple.addWork} />
        </div>
      )}
    </div>
  );
}

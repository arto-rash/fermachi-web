import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { SetPageTitle } from "@/components/PageTitle";
import { Empty } from "@/components/ui";
import { getContact, getNearbyJobs, getTractorCatalog } from "@/lib/services";
import { MissedWorks } from "./MissedWorks";
import { getT } from "@/lib/locale";
import { requireUser } from "@/lib/session";
import { roleOf } from "@/lib/role";
import { NearbyJobs } from "./NearbyJobs";

export const dynamic = "force-dynamic";

/** Traktor sahibi → "İşlər": every open job, the ones I can take first. */
export default async function NearbyJobsPage({ searchParams }: { searchParams: Promise<{ work?: string }> }) {
  const [user, t, { work }] = await Promise.all([requireUser(), getT(), searchParams]);
  // The whole tractor side sees the jobs (unapproved ones too, with why they can't take them).
  if (roleOf(user) !== "owner") {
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
  // All jobs come back; the work dropdown filters them in the page.
  const [catalog, { jobs, missedWorks }, contact] = await Promise.all([
    getTractorCatalog(),
    getNearbyJobs(),
    getContact().catch(() => null),
  ]);
  return (
    <div>
      {/* The bar says "İşlər"; the page goes straight to the count and the dropdown. */}
      <SetPageTitle title={t.tractorJob.nearbyTitle} />
      <NearbyJobs jobs={jobs} works={catalog.data} work={workId ?? null} whatsapp={contact?.whatsapp || contact?.phone || null} />
      {missedWorks.length > 0 && (
        <div className="mt-4">
          <MissedWorks works={missedWorks} text={t.simple.missedWorks} action={t.simple.addWork} />
        </div>
      )}
    </div>
  );
}

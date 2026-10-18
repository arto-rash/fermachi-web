import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { ACTIVE_STAGES, JobCard, jobHint, jobRank } from "@/components/JobCard";
import { Empty, Icon, StatusBadge } from "@/components/ui";
import { getTractorCatalog, listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { workPhoto } from "@/lib/photos";
import { roleOf } from "@/lib/role";
import type { Booking } from "@/lib/api-types";

export const dynamic = "force-dynamic";

/**
 * İşlərim: my tractor jobs, the ones waiting on me first ("Sənin növbən"),
 * then the rest; one switch between what's going on and what's past.
 * MARKET (disabled): the marketplace orders list (BookingsList, WorkTabs with
 * Elanlarım) lived here. Orders from before the switch still show at the foot
 * while they're open, so they can finish.
 */
export default async function MyWork({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const [user, t, locale, { show }] = await Promise.all([requireUser(), getT(), getLocale(), searchParams]);
  const past = show === "past";
  const [jobsRes, allRes, catalog] = await Promise.all([
    listBookings({ page: 1, per_page: 100, kind: "tractor_job" }),
    listBookings({ page: 1, per_page: 50 }).catch(() => null),
    getTractorCatalog().catch(() => null),
  ]);
  const jobs = pickArray(jobsRes).filter((b) => b.kind === "tractor_job");
  const isActive = (b: Booking) => ACTIVE_STAGES.includes(b.stage ?? "") || (b.stage === "completed" && !b.has_my_review);
  const shown = jobs.filter((b) => (past ? !isActive(b) : isActive(b))).sort((a, b) => jobRank(a, t) - jobRank(b, t));
  const mine = past ? [] : shown.filter((b) => jobHint(b, t)?.mine);
  const rest = past ? shown : shown.filter((b) => !jobHint(b, t)?.mine);
  const oldOrders = past
    ? []
    : (allRes ? pickArray(allRes) : []).filter((b) => b.kind !== "tractor_job" && ["pending", "accepted", "scheduled", "in_progress"].includes(b.status));
  const photoOf = (b: Booking) => workPhoto(b.category?.slug, catalog?.data.find((s) => s.category_id === b.category?.id)?.image_url);
  const z = t.simple;
  const role = roleOf(user);

  const tab = (key: "active" | "past", label: string) => {
    const on = (key === "past") === past;
    return (
      <Link
        href={key === "past" ? "/bookings?show=past" : "/bookings"}
        aria-current={on ? "page" : undefined}
        className={`flex-1 rounded-full py-2.5 text-center text-[15px] font-bold ${on ? "bg-[var(--card)] shadow-[var(--shadow-card)]" : "text-[var(--muted)]"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <div className="mx-auto max-w-[720px] space-y-4 lg:max-w-none">
      <PageHeader title={t.nav.myWork} />
      <div className="flex gap-1 rounded-full bg-[var(--surface-2)] p-1 lg:max-w-sm">
        {tab("active", z.active)}
        {tab("past", z.past)}
      </div>

      {mine.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="display text-xl">{z.yourTurn}</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {mine.map((b) => (
              <JobCard key={b.id} b={b} t={t} locale={locale} photo={photoOf(b)} />
            ))}
          </div>
        </section>
      )}
      {rest.length > 0 && (
        <section className="space-y-2.5">
          {mine.length > 0 && <h2 className="display text-xl">{z.others}</h2>}
          <div className="grid gap-3 lg:grid-cols-2">
            {rest.map((b) => (
              <JobCard key={b.id} b={b} t={t} locale={locale} photo={photoOf(b)} />
            ))}
          </div>
        </section>
      )}
      {shown.length === 0 && (
        <Empty
          icon={past ? "time" : "tractor"}
          title={past ? z.noPast : z.noJobs}
          hint={past ? undefined : role === "farmer" ? z.noJobsFarmer : role === "owner" ? z.noJobsOwner : z.noJobsDriver}
          action={
            !past && role === "farmer" ? (
              <Link href="/tractor/new" className="btn btn-accent">
                {z.callTractor}
              </Link>
            ) : !past && role === "owner" ? (
              <Link href="/tractor/jobs" className="btn btn-primary">
                {t.tractorJob.nearbyTitle}
              </Link>
            ) : undefined
          }
        />
      )}

      {oldOrders.length > 0 && (
        <section className="space-y-2.5 pt-2">
          <h2 className="text-[15px] font-bold text-[var(--muted)]">{z.oldOrders}</h2>
          {oldOrders.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="card card-hover flex items-center gap-3 p-3">
              <Icon name="receipt" size={20} className="text-[var(--muted)]" />
              <span className="min-w-0 flex-1 truncate font-semibold">{b.listing?.title ?? b.category?.name ?? `#${b.id}`}</span>
              {(b.agreed_price ?? b.quoted_price) != null && <span className="text-sm font-bold">{fmtMoney(b.agreed_price ?? b.quoted_price, b.currency, locale)}</span>}
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}

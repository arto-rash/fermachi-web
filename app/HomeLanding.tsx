import Link from "next/link";
import { GuestBar } from "@/components/GuestBar";
import { HeroSlides } from "@/components/HeroSlides";
import { JobCard, ACTIVE_STAGES, jobRank } from "@/components/JobCard";
import { PhotoHeader, PhotoSheet } from "@/components/PhotoHeader";
import { SetPageTitle } from "@/components/PageTitle";
import { Icon } from "@/components/ui";
import { NearbyJobs } from "@/app/tractor/jobs/NearbyJobs";
import { MissedWorks } from "@/app/tractor/jobs/MissedWorks";
import { InviteList } from "@/app/tractor/invites/InviteList";
import { getLocale, getT } from "@/lib/locale";
import { getNearbyJobs, getTractorCatalog, getWeather, listBanners, listBookings, listEquipment, listOperatorInvites, pickArray } from "@/lib/services";
import { servicePhoto, workPhoto } from "@/lib/photos";
import { tService, type Dict } from "@/lib/i18n";
import { roleApproved, roleOf } from "@/lib/role";
import { trimNum } from "@/lib/tractor";
import type { Booking, TractorCatalog, TractorService, User } from "@/lib/api-types";

const SEASON_FALLBACK = 4;
const NEARBY_ON_HOME = 5;

/** The home "Mövsümün işləri": what is in season, else the most ordered works. */
function seasonWorks(all: TractorService[]): TractorService[] {
  const now = all.filter((s) => s.in_season);
  if (now.length) return now;
  return [...all].sort((a, b) => (b.orders_last_90d ?? 0) - (a.orders_last_90d ?? 0) || a.sort_order - b.sort_order).slice(0, SEASON_FALLBACK);
}

/**
 * Əsas: one thing to do, by who you are (one role per account).
 * - Farmer: "Traktor çağır", then their jobs, then the season's works.
 * - Owner: the jobs nearby with a filled-in offer one tap away, then theirs.
 * - Driver: their invites to accept, then their jobs.
 * - Guest: "Traktor çağır" through sign-up.
 * Everyone: the hero is the first slide; the admin's promo banners follow.
 * MARKET (disabled): search, the shelf tiles and the newest listings
 * were here; the assistant, news and weather cards moved to Profil.
 */
export async function HomeLanding({ user }: { user: User | null }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const z = t.simple;
  const isGuest = !user;
  const role = roleOf(user);
  const approved = user ? roleApproved(user) : false;

  // Best-effort, all of it: a failed call hides a section, never the page.
  const [catalog, weather, jobsRes, nearbyRes, invites, tractors, banners] = await Promise.all([
    getTractorCatalog().catch(() => null),
    isGuest ? null : getWeather().catch(() => null),
    isGuest ? null : listBookings({ page: 1, per_page: 30, kind: "tractor_job" }).catch(() => null),
    !isGuest && role === "owner" && approved ? getNearbyJobs().catch(() => null) : null,
    !isGuest && role === "driver" && approved ? listOperatorInvites().catch(() => []) : [],
    !isGuest && role === "owner" && approved ? listEquipment({ per_page: 50 }).then(pickArray).catch(() => null) : null,
    listBanners().catch(() => []),
  ]);
  const nearby = nearbyRes?.jobs ?? [];
  const myJobs = (jobsRes ? pickArray(jobsRes) : []).filter(
    (b) => b.kind === "tractor_job" && (ACTIVE_STAGES.includes(b.stage ?? "") || (b.stage === "completed" && !b.has_my_review)),
  );
  // My move first.
  myJobs.sort((a, b) => jobRank(a, t) - jobRank(b, t));
  const hasTractor = (tractors ?? []).some((e) => e.category?.slug === "tractor");
  const liveInvites = invites.filter((i) => i.status === "pending");
  const orderHref = (slug?: string) => {
    const to = slug ? `/tractor/new?service=${encodeURIComponent(slug)}` : "/tractor/new";
    return isGuest ? `/register?next=${encodeURIComponent(to)}` : to;
  };
  const canOrder = !!catalog?.enabled && (isGuest || role === "farmer");
  const photoOf = (b: Booking) => workPhoto(b.category?.slug, catalog?.data.find((s) => s.category_id === b.category?.id)?.image_url);

  const title =
    isGuest || role === "farmer"
      ? t.home.heroTitle
      : role === "owner"
        ? approved
          ? z.nearbyN(nearby.length)
          : z.ownerHero
        : approved && liveInvites.length > 0
          ? z.invitesN(liveInvites.length)
          : z.driverHero;

  return (
    <div>
      <SetPageTitle title={t.nav.dashboard} />
      <HeroSlides
        banners={banners}
        hero={
          <PhotoHeader
            fill={banners.length > 0}
            src="/photos/hero.jpg"
            alt=""
            title={title}
            badge={
              weather?.town ? (
                <Link href="/weather" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/30 bg-[rgba(20,24,14,0.45)] px-3.5 text-sm font-semibold text-white backdrop-blur-sm">
                  <Icon name="pin" size={15} />
                  {weather.town} · {Math.round(weather.temperature_c)}°
                </Link>
              ) : undefined
            }
          >
            {canOrder && (
              <Link href={orderHref()} className="btn btn-accent btn-lg">
                {z.callTractor}
                <Icon name="chevronForward" size={18} />
              </Link>
            )}
          </PhotoHeader>
        }
      />

      <PhotoSheet>
        {isGuest && <GuestBar next="/" />}

        {!isGuest && role !== "farmer" && !approved && <ApprovalCard user={user} t={t} />}

        {/* Owner: a tractor first, then the work around it. */}
        {!isGuest && role === "owner" && approved && !hasTractor && tractors !== null && (
          <Link href="/equipment?new=1" className="card card-hover flex items-center gap-3 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
              <Icon name="tractor" size={24} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-extrabold">{z.addTractor}</span>
              <span className="block text-[13px] text-[var(--muted)]">{z.addTractorSub}</span>
            </span>
            <Icon name="chevronForward" size={18} className="text-[var(--muted)]" />
          </Link>
        )}
        {!isGuest && role === "owner" && approved && (hasTractor || tractors === null) && (
          <section>
            <SectionHead title={t.tractorJob.nearbyTitle} href={nearby.length > NEARBY_ON_HOME ? "/tractor/jobs" : undefined} more={t.common.seeAll} />
            {nearby.length === 0 ? (
              (nearbyRes?.missedWorks.length ?? 0) > 0 ? (
                <MissedWorks works={nearbyRes!.missedWorks} text={z.missedWorks} action={z.addWork} />
              ) : (
                <p className="card p-4 text-sm text-[var(--muted)]">{z.noNearby}</p>
              )
            ) : (
              <NearbyJobs
                jobs={nearby}
                works={catalog?.data ?? []}
                canDrive={!!user.is_operator && user.operator_status === "approved"}
                drivesSelf={!!user.owner_profile?.drives_self}
                embedded
                limit={NEARBY_ON_HOME}
              />
            )}
          </section>
        )}

        {/* Driver: invites, answered right here. */}
        {!isGuest && role === "driver" && approved && (
          <section>
            <SectionHead title={t.tractorJob.invitesTitle} />
            {liveInvites.length === 0 ? (
              <p className="card p-4 text-sm text-[var(--muted)]">{z.noInvites}</p>
            ) : (
              <InviteList invites={liveInvites} cardsOnly />
            )}
          </section>
        )}

        {myJobs.length > 0 && (
          <section className="mt-6 first:mt-0">
            <SectionHead title={z.yourJobs} href="/bookings" more={t.common.seeAll} />
            <div className="grid gap-3 lg:grid-cols-2">
              {myJobs.slice(0, 6).map((b) => (
                <JobCard key={b.id} b={b} t={t} locale={locale} photo={photoOf(b)} />
              ))}
            </div>
          </section>
        )}

        {canOrder && catalog && <Season catalog={catalog} t={t} orderHref={orderHref} />}
      </PhotoSheet>
    </div>
  );
}

function SectionHead({ title, href, more }: { title: string; href?: string; more?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="display text-xl">{title}</h2>
      {href && more && (
        <Link href={href} className="text-link -mr-2 text-[13px] text-[var(--muted)]">
          {more}
        </Link>
      )}
    </div>
  );
}

/** Owner or driver not approved yet: what's happening and what to do. */
function ApprovalCard({ user, t }: { user: User; t: Dict }) {
  const z = t.simple;
  const owner = roleOf(user) === "owner";
  const status = owner ? user.owner_status : user.operator_status;
  const reason = owner ? user.owner_rejection_reason : user.operator_rejection_reason;
  const setup = owner ? "/tractor/owner" : "/tractor/operator";
  if (status === "pending") {
    return (
      <div className="card flex items-start gap-3 p-4">
        <Icon name="time" size={24} className="mt-0.5 shrink-0 text-[var(--amber)]" />
        <div>
          <div className="text-[17px] font-extrabold">{z.docsChecking}</div>
          <p className="mt-0.5 text-sm text-[var(--muted)]">{z.docsCheckingSub}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="card p-4">
      <div className="text-[17px] font-extrabold">{status === "rejected" ? z.docsRejected : z.finishSetup}</div>
      <p className="mt-0.5 text-sm text-[var(--muted)]">{status === "rejected" && reason ? reason : owner ? z.finishSetupOwner : z.finishSetupDriver}</p>
      <Link href={setup} className="btn btn-primary mt-3">
        {status === "rejected" ? z.sendAgain : z.finishSetupCta}
      </Link>
    </div>
  );
}

function Season({ catalog, t, orderHref }: { catalog: TractorCatalog; t: Dict; orderHref: (slug?: string) => string }) {
  const season = seasonWorks(catalog.data);
  if (!season.length) return null;
  return (
    <section className="mt-6">
      <SectionHead title={t.tarla.seasonTitle} />
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 no-scrollbar min-[600px]:-mx-6 min-[600px]:px-6 lg:mx-0 lg:px-0">
        {season.map((s) => (
          <Link key={s.id} href={orderHref(s.slug)} className="press relative h-40 w-[150px] shrink-0 overflow-hidden rounded-[20px] bg-[var(--auth-green)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={servicePhoto(s)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute inset-x-0 bottom-0 h-[100px] bg-[linear-gradient(0deg,var(--photo-fade),rgba(20,24,14,0))]" aria-hidden />
            <span className="absolute inset-x-3 bottom-3 text-white">
              <span className="block truncate text-[15px] font-extrabold">{tService(t, s.slug, s.name)}</span>
              <span className="block text-xs opacity-90">{t.tarla.avgPerHa(trimNum(s.reference_price_per_ha))}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

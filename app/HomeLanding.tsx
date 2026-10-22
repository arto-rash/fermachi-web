import Link from "next/link";
import { fmtAmount } from "@/lib/format";
import { GuestBar } from "@/components/GuestBar";
import { BannerCard, HeroSlides } from "@/components/HeroSlides";
import { JobCard, ACTIVE_STAGES, jobRank } from "@/components/JobCard";
import { PhotoHeader, PhotoSheet } from "@/components/PhotoHeader";
import { SetPageTitle, SetTopBarExtra } from "@/components/PageTitle";
import { Icon } from "@/components/ui";
import { NearbyJobs } from "@/app/tractor/jobs/NearbyJobs";
import { MissedWorks } from "@/app/tractor/jobs/MissedWorks";
import { getLocale, getT } from "@/lib/locale";
import { getContact, getNearbyJobs, getTractorCatalog, getWeather, listBanners, listBookings, listEquipment, pickArray } from "@/lib/services";
import { servicePhoto, workPhoto } from "@/lib/photos";
import { tService, type Dict } from "@/lib/i18n";
import { roleApproved, roleOf } from "@/lib/role";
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
 * - Traktor sahibi (owner or driver at sign-up): the open jobs, the ones they
 *   can take first with "Qəbul et" (first come, first served), then theirs.
 * - Guest: "Traktor çağır" through sign-up.
 * Everyone: the hero, then the admin's promo banners as a card (side by side on wide laptops).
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
  // Every tractor-side account sees all open jobs, approved or not, with a
  // tractor or not; each job says why it can't be taken.
  const owner = !isGuest && role === "owner";
  const [catalog, weather, jobsRes, nearbyRes, tractors, banners, contact] = await Promise.all([
    getTractorCatalog().catch(() => null),
    isGuest ? null : getWeather().catch(() => null),
    isGuest ? null : listBookings({ page: 1, per_page: 30, kind: "tractor_job" }).catch(() => null),
    owner ? getNearbyJobs().catch(() => null) : null,
    owner ? listEquipment({ per_page: 50 }).then(pickArray).catch(() => null) : null,
    listBanners().catch(() => []),
    owner ? getContact().catch(() => null) : null,
  ]);
  const nearby = nearbyRes?.jobs ?? [];
  const myJobs = (jobsRes ? pickArray(jobsRes) : []).filter(
    (b) => b.kind === "tractor_job" && (ACTIVE_STAGES.includes(b.stage ?? "") || (b.stage === "completed" && !b.has_my_review)),
  );
  // My move first.
  myJobs.sort((a, b) => jobRank(a, t) - jobRank(b, t));
  const hasTractor = (tractors ?? []).some((e) => e.category?.slug === "tractor");
  const takeable = nearby.filter((b) => b.can_take).length;
  const orderHref = (slug?: string) => {
    const to = slug ? `/tractor/new?service=${encodeURIComponent(slug)}` : "/tractor/new";
    return isGuest ? `/register?next=${encodeURIComponent(to)}` : to;
  };
  const canOrder = !!catalog?.enabled && (isGuest || role === "farmer");
  const photoOf = (b: Booking) => workPhoto(b.category?.slug, catalog?.data.find((s) => s.category_id === b.category?.id)?.image_url);

  const title = isGuest || role === "farmer" ? t.home.heroTitle : takeable > 0 ? z.nearbyN(takeable) : z.ownerHero;

  const heroFor = (fill: boolean) => (
    <PhotoHeader
      fill={fill}
      src="/photos/hero.jpg"
      alt=""
      title={title}
      subtitle={isGuest || role === "farmer" ? z.heroSub : z.ownerHeroSub}
    >
      {canOrder && (
        <Link href={orderHref()} className="btn btn-accent btn-lg">
          {z.callTractor}
          <Icon name="chevronForward" size={18} />
        </Link>
      )}
    </PhotoHeader>
  );

  return (
    <div>
      <SetPageTitle title={t.nav.dashboard} />
      {/* The weather sits in the top bar beside the bell, as in the app. */}
      {weather?.town && (
        <SetTopBarExtra>
          <Link
            href="/weather"
            className="weather-chip mr-1 inline-flex h-9 min-w-0 max-w-[150px] items-center gap-1 rounded-full border border-[var(--border)] px-3 text-[13px] font-semibold"
          >
            <Icon name="pin" size={14} className="shrink-0" />
            <span className="truncate">{weather.town}</span>
            <span className="shrink-0">· {Math.round(weather.temperature_c)}°</span>
          </Link>
        </SetTopBarExtra>
      )}
      <HeroSlides banners={banners} hero={heroFor(false)} heroFill={heroFor(true)} />

      <PhotoSheet>
        {/* Below xl the banners are their own card under the hero (the app's layout). */}
        <BannerCard banners={banners} />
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
        {!isGuest && role === "owner" && (nearby.length > 0 || (approved && (hasTractor || tractors === null))) && (
          <section className="mt-6 first:mt-0">
            <SectionHead title={t.tractorJob.nearbyTitle} href={nearby.length > NEARBY_ON_HOME ? "/tractor/jobs" : undefined} more={t.common.seeAll} />
            {nearby.length === 0 ? (
              (nearbyRes?.missedWorks.length ?? 0) > 0 ? (
                <MissedWorks works={nearbyRes!.missedWorks} text={z.missedWorks} action={z.addWork} />
              ) : (
                <p className="card p-4 text-sm text-[var(--muted)]">{z.noNearby}</p>
              )
            ) : (
              <>
                <NearbyJobs jobs={nearby} works={catalog?.data ?? []} whatsapp={contact?.whatsapp || contact?.phone || null} embedded limit={NEARBY_ON_HOME} />
                {takeable === 0 && (nearbyRes?.missedWorks.length ?? 0) > 0 && (
                  <div className="mt-3">
                    <MissedWorks works={nearbyRes!.missedWorks} text={z.missedWorks} action={z.addWork} />
                  </div>
                )}
              </>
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

/** The tractor side not approved yet: what's happening and what to do (one setup form for both). */
function ApprovalCard({ user, t }: { user: User; t: Dict }) {
  const z = t.simple;
  const pending = user.owner_status === "pending" || user.operator_status === "pending";
  const status = pending ? "pending" : user.owner_status === "rejected" || user.operator_status === "rejected" ? "rejected" : "none";
  const reason = user.owner_rejection_reason || user.operator_rejection_reason;
  const setup = "/tractor/owner";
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
      <p className="mt-0.5 text-sm text-[var(--muted)]">{status === "rejected" && reason ? reason : z.finishSetupOwner}</p>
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
              <span className="block text-xs opacity-90">{t.tarla.avgPerHa(fmtAmount(s.reference_price_per_ha))}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

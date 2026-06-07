import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, ProgressBar, Avatar } from "@/components/ui";
import { listBookings, listFarms, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime, titleCase } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const ACTIVE: Booking["status"][] = ["accepted", "in_progress"];
const UPCOMING: Booking["status"][] = ["pending", "accepted"];

export default async function FarmerDashboard() {
  const [user, t, locale] = await Promise.all([requireUser(), getT(), getLocale()]);
  const [bookingsRes, farmsRes] = await Promise.all([listBookings(), listFarms()]);
  const bookings = pickArray(bookingsRes);
  const farms = pickArray(farmsRes);

  const active = bookings.find((b) => b.status === "in_progress");
  const upcoming = bookings
    .filter((b) => UPCOMING.includes(b.status))
    .sort(
      (a, b) =>
        (a.scheduled_for ? +new Date(a.scheduled_for) : 0) -
        (b.scheduled_for ? +new Date(b.scheduled_for) : 0),
    );
  const completed = bookings.filter((b) => b.status === "completed");

  const totalSpent = completed.reduce((s, b) => s + (b.final_price ?? b.quoted_price ?? 0), 0);
  const hectaresServed = completed.reduce(
    (s, b) => s + (b.actual_hectares ?? b.estimated_hectares ?? 0),
    0,
  );
  const currency =
    completed.find((b) => b.currency)?.currency ?? bookings.find((b) => b.currency)?.currency;

  return (
    <div>
      <PageHeader
        title={`${t.farmer.dashboard.welcome}, ${user.name.split(" ")[0]}`}
        subtitle={t.farmer.dashboard.blurb}
        actions={
          <Link href="/farmer/book" className="btn btn-primary">
            {t.farmer.dashboard.newBooking}
          </Link>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat
          label={t.farmer.dashboard.activeBookings}
          value={bookings.filter((b) => ACTIVE.includes(b.status)).length}
          hint={t.farmer.dashboard.acrossFarms(farms.length)}
        />
        <Stat
          label={t.farmer.dashboard.hectaresServed}
          value={`${hectaresServed.toFixed(1)} ${t.common.hectares}`}
          hint={t.farmer.dashboard.completedCount(completed.length)}
        />
        <Stat
          label={t.farmer.dashboard.spent}
          value={fmtMoney(totalSpent, currency, locale)}
          hint={t.farmer.dashboard.acrossCompleted}
        />
        <Stat
          label={t.farmer.dashboard.avgPerHa}
          value={hectaresServed ? fmtMoney(totalSpent / hectaresServed, currency, locale) : "—"}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t.farmer.dashboard.activeJob}
            subtitle={t.farmer.dashboard.operatorStatus}
            action={
              active && (
                <Link href={`/farmer/bookings/${active.id}`} className="btn btn-outline btn-sm">
                  {t.farmer.dashboard.track} →
                </Link>
              )
            }
          />
          {active ? (
            <div className="p-5">
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {active.operator && (
                      <Avatar name={active.operator.name} color="#1f6b3a" size={42} />
                    )}
                    <div>
                      <div className="font-semibold">
                        {active.operator?.name ?? t.farmer.dashboard.operatorPending}
                      </div>
                      <div className="text-xs text-[var(--muted)]">
                        {active.listing?.title ?? t.farmer.dashboard.tractorPending}
                      </div>
                    </div>
                    <span className="ml-auto">
                      <StatusBadge status={active.status} />
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <div className="text-xs text-[var(--muted)]">{t.common.service}</div>
                      <div className="font-medium">
                        {tService(t, active.category?.slug, active.category?.name)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[var(--muted)]">{t.common.field}</div>
                      <div className="font-medium">{active.farm?.name ?? "—"}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[var(--muted)]">
                        {t.farmer.bookingDetail.started}
                      </div>
                      <div className="font-medium">
                        {fmtDateTime(active.started_at ?? active.scheduled_for, locale)}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[var(--muted)]">{t.common.total}</div>
                      <div className="font-medium">
                        {fmtMoney(
                          active.final_price ?? active.quoted_price ?? 0,
                          active.currency,
                          locale,
                        )}
                      </div>
                    </div>
                  </div>
                  {active.actual_hectares && active.estimated_hectares && (
                    <div>
                      <div className="flex justify-between text-xs text-[var(--muted)] mb-1">
                        <span>
                          {active.actual_hectares} / {active.estimated_hectares} {t.common.hectares}
                        </span>
                        <span>
                          {Math.round((active.actual_hectares / active.estimated_hectares) * 100)}%
                        </span>
                      </div>
                      <ProgressBar
                        value={(active.actual_hectares / active.estimated_hectares) * 100}
                      />
                    </div>
                  )}
                </div>
                <div className="rounded-xl bg-[#eef3e8] p-4 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-[var(--muted)] uppercase tracking-wide mb-1">
                      {t.farmer.dashboard.booking}
                    </div>
                    <div className="font-mono text-sm">{active.reference}</div>
                    <div className="text-xs text-[var(--muted)] mt-2">{t.common.notes}</div>
                    <div className="text-sm">{active.notes || "—"}</div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button className="btn btn-outline btn-sm">{t.common.message}</button>
                    <button className="btn btn-outline btn-sm">{t.common.call}</button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-sm text-[var(--muted)]">
              {t.farmer.dashboard.noActive}{" "}
              <Link href="/farmer/book" className="text-[var(--primary)] font-medium">
                {t.farmer.dashboard.bookOne} →
              </Link>
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            title={t.farmer.dashboard.spending}
            subtitle={t.farmer.dashboard.allCompleted}
          />
          <div className="p-5">
            <div className="font-semibold text-3xl">{fmtMoney(totalSpent, currency, locale)}</div>
            <div className="text-[var(--muted)] text-xs mt-1">
              {t.farmer.dashboard.completedCount(completed.length)}
            </div>
            <div className="text-xs text-[var(--muted)] mt-3">
              {t.farmer.dashboard.inflightEscrow}
            </div>
            <div className="text-lg font-semibold">
              {fmtMoney(
                bookings
                  .filter((b) => ["accepted", "in_progress"].includes(b.status))
                  .reduce((s, b) => s + (b.quoted_price ?? 0), 0),
                currency,
                locale,
              )}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title={t.farmer.dashboard.upcomingBookings}
            action={
              <Link
                href="/farmer/bookings"
                className="text-sm text-[var(--primary)] font-medium"
              >
                {t.common.seeAll} →
              </Link>
            }
          />
          <div className="divide-soft">
            {upcoming.slice(0, 5).map((b) => (
              <Link
                key={b.id}
                href={`/farmer/bookings/${b.id}`}
                className="flex items-center gap-4 p-4 hover:bg-[#f6f8f3] transition-colors"
              >
                <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white text-xs font-semibold bg-[var(--primary)]">
                  {tService(t, b.category?.slug, b.category?.name).slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">
                    {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                    {b.farm?.name ? ` — ${b.farm.name}` : ""}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {fmtDateTime(b.scheduled_for, locale)}
                    {b.listing?.title && ` · ${b.listing.title}`}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold">
                    {fmtMoney(b.quoted_price ?? 0, b.currency, locale)}
                  </div>
                  <div className="mt-0.5">
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              </Link>
            ))}
            {upcoming.length === 0 && (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                {t.farmer.dashboard.noUpcoming}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t.farmer.dashboard.myFarms}
            action={
              <Link href="/farmer/farms" className="text-sm text-[var(--primary)] font-medium">
                {t.farmer.dashboard.manage} →
              </Link>
            }
          />
          <div className="divide-soft">
            {farms.length === 0 && (
              <div className="p-8 text-sm text-[var(--muted)] text-center">
                {t.farmer.dashboard.noFarmsCta}
                <div className="mt-3">
                  <Link href="/farmer/farms" className="btn btn-primary btn-sm">
                    {t.farmer.dashboard.addFarm}
                  </Link>
                </div>
              </div>
            )}
            {farms.map((f) => (
              <div key={f.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-sm">{f.name}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {[
                        f.size_hectares != null ? `${f.size_hectares} ${t.common.hectares}` : null,
                        f.primary_crop,
                        f.region,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  {f.soil_type && (
                    <span className="badge badge-gray">{titleCase(f.soil_type)}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

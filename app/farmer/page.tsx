import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, Avatar } from "@/components/ui";
import {
  listBookings,
  listFarms,
  listProviderListings,
  pickArray,
} from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking } from "@/lib/api-types";

export const dynamic = "force-dynamic";

const ACTIVE: Booking["status"][] = ["accepted", "in_progress"];
const UPCOMING: Booking["status"][] = ["pending", "accepted"];

export default async function MemberDashboard() {
  const [user, t, locale] = await Promise.all([requireUser(), getT(), getLocale()]);
  const [bookingsRes, farmsRes, listingsRes] = await Promise.all([
    listBookings(),
    listFarms(),
    listProviderListings(),
  ]);
  const bookings = pickArray(bookingsRes);
  const farms = pickArray(farmsRes);
  const listings = pickArray(listingsRes);

  // Split the unified booking feed into the two sides of the marketplace.
  // Buying = where I'm the customer; selling = where I'm the provider.
  const buying = bookings.filter((b) => b.customer?.id === user.id);
  const selling = bookings.filter((b) => b.provider?.id === user.id);

  // --- Buying side ---
  const activeOrders = buying.filter((b) => ACTIVE.includes(b.status));
  const upcoming = buying
    .filter((b) => UPCOMING.includes(b.status))
    .sort(
      (a, b) =>
        (a.scheduled_for ? +new Date(a.scheduled_for) : 0) -
        (b.scheduled_for ? +new Date(b.scheduled_for) : 0),
    );
  const completedBuy = buying.filter((b) => b.status === "completed");
  const totalSpent = completedBuy.reduce(
    (s, b) => s + (b.final_price ?? b.quoted_price ?? 0),
    0,
  );

  // --- Selling side ---
  const incoming = selling.filter((b) => b.status === "pending");
  const activeJobs = selling.filter((b) => b.status === "in_progress");
  const completedSell = selling.filter((b) => b.status === "completed");
  // Earnings: provider keeps 90% (10% platform fee), mirroring the seller view.
  const earnings = completedSell.reduce(
    (s, b) => s + Math.round((b.final_price ?? b.quoted_price ?? 0) * 0.9),
    0,
  );

  const currency = bookings.find((b) => b.currency)?.currency;

  return (
    <div>
      <PageHeader
        title={`${t.farmer.dashboard.welcome}, ${user.name.split(" ")[0]}`}
        subtitle={t.farmer.dashboard.blurb}
        actions={
          <div className="flex items-center gap-2">
            <Link href="/owner/fleet" className="btn btn-outline">
              {t.nav.myListings}
            </Link>
            <Link href="/farmer/book" className="btn btn-primary">
              {t.farmer.dashboard.newBooking}
            </Link>
          </div>
        }
      />

      {/* Buying summary */}
      <div className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-2">
        {t.nav.myOrders}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat
          label={t.farmer.dashboard.activeBookings}
          value={activeOrders.length}
          hint={t.farmer.dashboard.acrossFarms(farms.length)}
        />
        <Stat
          label={t.farmer.dashboard.spent}
          value={fmtMoney(totalSpent, currency, locale)}
          hint={t.farmer.dashboard.completedCount(completedBuy.length)}
        />
        <Stat label={t.farmer.dashboard.myFarms} value={farms.length} />
        <Stat
          label={t.nav.myOrders}
          value={buying.length}
          hint={t.farmer.dashboard.completedCount(completedBuy.length)}
        />
      </div>

      {/* Selling summary */}
      <div className="text-[11px] uppercase tracking-wider text-[var(--muted)] font-semibold mb-2">
        {t.nav.myListings}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat label={t.nav.myListings} value={listings.length} />
        <Stat
          label={t.owner.dashboard.pendingRequests}
          value={incoming.length}
          hint={t.owner.dashboard.awaitsApproval}
        />
        <Stat label={t.owner.dashboard.activeJobs} value={activeJobs.length} />
        <Stat
          label={t.owner.dashboard.earnings}
          value={fmtMoney(earnings, currency, locale)}
          hint={t.owner.dashboard.netHint}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Buying: upcoming orders */}
        <Card>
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
                  {tService(t, b.category?.slug, b.category?.name)
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">
                    {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                    {b.farm?.name ? ` — ${b.farm.name}` : ""}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {fmtDateTime(b.scheduled_for, locale)}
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
                {t.farmer.dashboard.noUpcoming}{" "}
                <Link href="/farmer/book" className="text-[var(--primary)] font-medium">
                  {t.farmer.dashboard.bookOne} →
                </Link>
              </div>
            )}
          </div>
        </Card>

        {/* Selling: incoming requests */}
        <Card>
          <CardHeader
            title={t.owner.dashboard.incomingTitle}
            subtitle={t.owner.dashboard.incomingSubtitle}
            action={
              <Link
                href="/owner/bookings"
                className="text-sm text-[var(--primary)] font-medium"
              >
                {t.common.seeAll} →
              </Link>
            }
          />
          <div className="divide-soft">
            {incoming.length === 0 && (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                {t.owner.dashboard.nothingToReview}
              </div>
            )}
            {incoming.slice(0, 5).map((b) => (
              <Link key={b.id} href="/owner/bookings" className="block p-4">
                <div className="flex items-center gap-4">
                  <Avatar name={b.customer.name} color="#1f6b3a" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {b.customer.name} · {tService(t, b.category?.slug, b.category?.name)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {b.farm?.name ?? "—"}
                      {b.estimated_hectares
                        ? ` · ${b.estimated_hectares} ${t.common.hectares}`
                        : ""}
                      {" · "}
                      {fmtDateTime(b.scheduled_for, locale)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">
                      {fmtMoney(b.quoted_price ?? 0, b.currency, locale)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {t.owner.dashboard.net}{" "}
                      {fmtMoney(Math.round((b.quoted_price ?? 0) * 0.9), b.currency, locale)}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        {/* My farms */}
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
            {farms.slice(0, 5).map((f) => (
              <div key={f.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-medium text-sm">{f.name}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {[
                        f.size_hectares != null
                          ? `${f.size_hectares} ${t.common.hectares}`
                          : null,
                        f.primary_crop,
                        f.region,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* My listings */}
        <Card>
          <CardHeader
            title={t.nav.myListings}
            action={
              <Link href="/owner/fleet" className="text-sm text-[var(--primary)] font-medium">
                {t.owner.dashboard.manage} →
              </Link>
            }
          />
          <div className="divide-soft">
            {listings.length === 0 && (
              <div className="p-8 text-sm text-[var(--muted)] text-center">
                {t.owner.fleet.noFleetHint}
                <div className="mt-3">
                  <Link href="/owner/fleet" className="btn btn-primary btn-sm">
                    {t.owner.fleet.add}
                  </Link>
                </div>
              </div>
            )}
            {listings.slice(0, 5).map((l) => (
              <Link
                key={l.id}
                href={`/owner/fleet/${l.id}`}
                className="flex items-center gap-3 p-4 hover:bg-[#f6f8f3] transition-colors"
              >
                <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-[var(--primary)]">
                  {l.photo_url && (
                    /* Plain <img> on purpose — avoids next/image remote-host config. */
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={l.photo_url}
                      alt={l.title}
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{l.title}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {l.category?.name ?? ""}
                  </div>
                </div>
                <StatusBadge status={l.status} />
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, Avatar } from "@/components/ui";
import { Donut } from "@/components/Chart";
import { listBookings, listProviderListings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function OwnerDashboard() {
  await requireUser();
  const [t, locale, listingsRes, bookingsRes] = await Promise.all([
    getT(),
    getLocale(),
    listProviderListings(),
    listBookings(),
  ]);
  const listings = pickArray(listingsRes);
  const bookings = pickArray(bookingsRes);

  const incoming = bookings.filter((b) => b.status === "pending");
  const active = bookings.filter((b) => b.status === "in_progress");
  const completed = bookings.filter((b) => b.status === "completed");
  const earnings = completed.reduce(
    (s, b) => s + Math.round((b.final_price ?? b.quoted_price ?? 0) * 0.9),
    0,
  );
  const escrow = active.reduce((s, b) => s + Math.round((b.quoted_price ?? 0) * 0.9), 0);
  const currency = bookings.find((b) => b.currency)?.currency;

  const statusCounts = {
    available: listings.filter((l) => l.status === "available").length,
    busy: listings.filter((l) => l.status === "busy").length,
    maintenance: listings.filter((l) => l.status === "maintenance").length,
    inactive: listings.filter((l) => l.status === "inactive").length,
  };

  return (
    <div>
      <PageHeader
        title={t.owner.dashboard.title}
        subtitle={`${listings.length} ${t.common.listings.toLowerCase()} · ${bookings.length} ${t.nav.bookings.toLowerCase()}`}
        actions={
          <Link href="/owner/fleet" className="btn btn-primary">
            {t.owner.dashboard.manage}
          </Link>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Stat
          label={t.owner.dashboard.earnings}
          value={fmtMoney(earnings, currency, locale)}
          hint={t.owner.dashboard.netHint}
        />
        <Stat
          label={t.owner.dashboard.escrow}
          value={fmtMoney(escrow, currency, locale)}
          hint={t.owner.dashboard.releasedHint}
        />
        <Stat label={t.owner.dashboard.activeJobs} value={active.length} />
        <Stat
          label={t.owner.dashboard.pendingRequests}
          value={incoming.length}
          hint={t.owner.dashboard.awaitsApproval}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader
            title={t.owner.dashboard.incomingTitle}
            subtitle={t.owner.dashboard.incomingSubtitle}
            action={
              <Link href="/owner/bookings" className="text-sm text-[var(--primary)] font-medium">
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
            {incoming.map((b) => (
              <Link key={b.id} href={`/owner/bookings`} className="block p-4">
                <div className="flex items-center gap-4">
                  <Avatar name={b.customer.name} color="#1f6b3a" />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium">
                      {b.customer.name} · {tService(t, b.category?.slug, b.category?.name)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {b.farm?.name ?? "—"}
                      {b.estimated_hectares ? ` · ${b.estimated_hectares} ${t.common.hectares}` : ""}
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
                      {fmtMoney(
                        Math.round((b.quoted_price ?? 0) * 0.9),
                        b.currency,
                        locale,
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title={t.owner.dashboard.fleetStatus} />
          <div className="p-5">
            {listings.length === 0 ? (
              <div className="text-sm text-[var(--muted)] text-center py-8">
                {t.owner.dashboard.noTractors}{" "}
                <Link href="/owner/fleet" className="text-[var(--primary)] font-medium">
                  {t.owner.dashboard.addOne} →
                </Link>
              </div>
            ) : (
              <Donut
                segments={[
                  { label: t.status.available, value: statusCounts.available, color: "#1f6b3a" },
                  { label: t.status.busy, value: statusCounts.busy, color: "#2c6fb0" },
                  { label: t.status.maintenance, value: statusCounts.maintenance, color: "#d8a23b" },
                  { label: t.status.inactive, value: statusCounts.inactive, color: "#6b7167" },
                ]}
              />
            )}
          </div>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title={t.owner.dashboard.activeJobsTitle} />
          <div className="divide-soft">
            {active.length === 0 && (
              <div className="p-6 text-center text-sm text-[var(--muted)]">
                {t.owner.dashboard.noActiveJobs}
              </div>
            )}
            {active.map((b) => (
              <div key={b.id} className="p-4 grid sm:grid-cols-[1fr_auto_auto] gap-4 items-center">
                <div>
                  <div className="font-medium">
                    {b.listing?.title ?? t.owner.dashboard.unassigned}
                  </div>
                  <div className="text-xs text-[var(--muted)]">
                    {b.customer.name} · {tService(t, b.category?.slug, b.category?.name)} ·{" "}
                    {b.estimated_hectares ?? b.actual_hectares ?? "—"} {t.common.hectares}
                  </div>
                </div>
                <StatusBadge status={b.status} />
                <Link href={`/owner/bookings`} className="btn btn-outline btn-sm">
                  {t.common.open}
                </Link>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

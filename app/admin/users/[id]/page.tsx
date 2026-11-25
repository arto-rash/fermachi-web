import { HistoryCard } from "@/components/admin/HistoryCard";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApiError } from "@/lib/api";
import { Avatar, Card, CardHeader, Chevron, Icon, Stat, StatusBadge } from "@/components/ui";
import { SectorIcon } from "@/components/SectorIcon";
import { adminGetUser, adminTractorAccount, getTractorCatalog, listCategories, listCities } from "@/lib/services";
import { TractorAccountCard, TractorCheck } from "../../approvals/TractorAccountCard";
import { EquipmentDialog } from "@/app/equipment/EquipmentDialog";
import { tractorLabel } from "@/lib/tractor";
import { UserEditSheet } from "./UserEditSheet";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate, fmtDateTime, fmtMoney, DEFAULT_CURRENCY } from "@/lib/format";
import { tSector, tStatus } from "@/lib/i18n";
import { TestAccountToggle } from "../TestAccountToggle";
import { UserRowActions } from "../UserRowActions";

export const dynamic = "force-dynamic";

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isFinite(userId)) notFound();

  const [t, locale, cities, types, functions, catalog] = await Promise.all([
    getT(),
    getLocale(),
    listCities().catch(() => []),
    listCategories("rental").catch(() => []),
    listCategories("service").catch(() => []),
    getTractorCatalog().catch(() => null),
  ]);

  let detail;
  let tractorSide;
  try {
    [detail, tractorSide] = await Promise.all([adminGetUser(userId), adminTractorAccount(userId).catch(() => null)]);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const u = detail.data;
  const s = detail.stats;
  const recent = detail.recent_bookings;
  const farms = detail.farms ?? [];
  const equipment = detail.equipment ?? [];
  const e = t.adminEdit;
  const au = t.admin.users;

  const contact: { label: string; value: string }[] = [
    { label: au.dPhone, value: u.phone ?? "–" },
    { label: au.dEmail, value: u.email ?? "–" },
    { label: au.tRegion, value: [u.region_label ?? u.region, u.country?.toUpperCase()].filter(Boolean).join(" · ") || "–" },
    { label: au.dJoined, value: fmtDate(u.created_at, locale) },
  ];

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="inline-flex items-center gap-1 text-sm text-[var(--muted)] hover:text-[var(--foreground)]">
        <Chevron dir="left" size={14} /> {au.title}
      </Link>

      {/* Identity */}
      <Card className="p-5">
        <div className="flex items-start gap-4 flex-wrap">
          <Avatar name={u.name} src={u.avatar_url} size={56} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold">{u.name}</h1>
              {u.is_active ? (
                <span className="badge badge-green">{au.active}</span>
              ) : (
                <span className="badge badge-red">{au.suspended}</span>
              )}
              {u.phone_verified === false && <span className="badge badge-amber">{au.dUnverified}</span>}
              {u.is_test && <span className="badge badge-gray" title={au.testHint}>{au.testBadge}</span>}
            </div>
            <div className="text-sm text-[var(--muted)] mt-0.5">
              {(u.roles ?? []).map((r) => t.userRole[r]).join(", ")}
              {(u.rating_count ?? 0) > 0 && ` · ★ ${u.rating_avg.toFixed(1)} (${u.rating_count})`}
            </div>
          </div>
          {/* Its own row on a phone, so the buttons never cover the name. */}
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <UserEditSheet user={u} tractor={tractorSide ?? null} cities={cities} machineTypes={types} />
            <TestAccountToggle userId={u.id} isTest={Boolean(u.is_test)} />
            <UserRowActions userId={u.id} active={Boolean(u.is_active)} />
          </div>
        </div>
      </Card>

      {/* Activity */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label={au.dOrdersPlaced} value={s.orders_placed} />
        <Stat label={au.dJobsTaken} value={s.jobs_taken} />
        <Stat label={au.dSpent} value={fmtMoney(s.spent, DEFAULT_CURRENCY, locale)} />
        <Stat label={au.dEarned} value={fmtMoney(s.earned, DEFAULT_CURRENCY, locale)} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Contact + profile */}
        <Card>
          <CardHeader title={au.dProfile} />
          <div className="p-5 space-y-3">
            {contact.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4 text-sm">
                <span className="text-[var(--muted)]">{row.label}</span>
                <span className="font-medium text-right">{row.value}</span>
              </div>
            ))}
            {u.sectors && u.sectors.length > 0 && (
              <div className="pt-1">
                <div className="text-[var(--muted)] text-sm mb-1.5">{au.tSectors}</div>
                <div className="flex flex-wrap gap-1.5">
                  {u.sectors.map((sec) => (
                    <span
                      key={sec.slug}
                      className="inline-flex items-center gap-1 rounded bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]"
                    >
                      <SectorIcon name={sec.icon} size={12} />
                      {tSector(t, sec.slug, sec.name)}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="flex items-center gap-4 pt-2 text-sm">
              <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                <Icon name="map" size={15} /> {s.farms} {au.dFarms}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                <Icon name="tag" size={15} /> {s.listings} {au.dListings}
              </span>
            </div>
          </div>
        </Card>

        {/* The member's farms. The stat above only ever said how many; an admin
            handling a dispute needs to see which fields, where, and how big. */}
        <Card>
          <CardHeader title={au.dFarmsTitle} subtitle={au.dFarmsCount(farms.length)} />
          {farms.length === 0 ? (
            <div className="p-8 text-center text-[var(--muted)] text-sm">{au.dNoFarms}</div>
          ) : (
            <ul className="divide-y">
              {farms.map((f) => (
                <li key={f.id} className="px-5 py-3 flex items-start gap-3">
                  <span className="mt-0.5 text-[var(--muted)] shrink-0">
                    <Icon name="map" size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{f.name}</div>
                    <div className="text-xs text-[var(--muted)] truncate">
                      {[
                        f.size_hectares != null
                          ? `${f.size_hectares} ${t.common.hectares}`
                          : null,
                        [f.region_label ?? f.region, f.address].filter(Boolean).join(", ") || null,
                        f.primary_crop,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "–"}
                    </div>
                    {f.sectors && f.sectors.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {f.sectors.map((sec) => (
                          <span
                            key={sec.slug}
                            className="inline-flex items-center gap-1 rounded bg-[var(--primary-soft)] px-2 py-0.5 text-xs font-medium text-[var(--primary)]"
                          >
                            <SectorIcon name={sec.icon} size={12} />
                            {tSector(t, sec.slug, sec.name)}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  {/* Only meaningful once the farm has been placed on the map. */}
                  {f.latitude && f.longitude ? (
                    <a
                      href={`https://www.google.com/maps?q=${f.latitude},${f.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm shrink-0"
                    >
                      {au.dOnMap}
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Recent activity */}
        <Card>
          <CardHeader title={t.admin.overview.recent} />
          {recent.length === 0 ? (
            <div className="p-8 text-center text-[var(--muted)] text-sm">{t.admin.overview.noBookings}</div>
          ) : (
            <ul className="divide-y">
              {recent.map((bk) => (
                <li key={bk.id}>
                  <Link href={`/admin/bookings/${bk.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--border-soft)]">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm truncate">{bk.reference}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {tStatus(t, bk.status)} · {bk.requested_at ? fmtDateTime(bk.requested_at, locale) : ""}
                    </div>
                  </div>
                  <StatusBadge status={bk.status} />
                  <div className="text-sm font-semibold tabular-nums">
                    {((v) => (v != null ? fmtMoney(v, bk.currency, locale) : "–"))(bk.final_price ?? bk.agreed_price ?? bk.offered_total ?? bk.quoted_price)}
                  </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* The tractor side: owner company, operator licence, strikes, decisions. */}
      {tractorSide && (tractorSide.owner || tractorSide.operator) && (
        <TractorAccountCard account={tractorSide} linkUser={false} showTractors={false} />
      )}

      {/* Their machines: the check (texpasport, approve / reject) and corrections. */}
      {equipment.length > 0 && (
        <Card>
          <CardHeader title={e.tractors} subtitle={String(equipment.length)} />
          <ul className="divide-y divide-[var(--border)]">
            {equipment.map((eq) => (
              <li key={eq.id} className="flex items-start gap-3 px-5 py-3">
                <Icon name="tractor" size={20} className="mt-0.5 shrink-0 text-[var(--primary)]" />
                <div className="min-w-0 flex-1 text-sm">
                  <div className="font-bold">{eq.type_slug === "tractor" ? tractorLabel(eq) : eq.name}</div>
                  <div className="text-[var(--muted)]">
                    {[eq.type_name, eq.plate_number, eq.year].filter(Boolean).join(" · ")}
                    {!eq.is_active && ` · ${t.tractorCheck.inactive}`}
                  </div>
                  {eq.type_slug === "tractor" && (
                    <TractorCheck id={eq.id} status={eq.approval_status} reason={eq.approval_reason} hasTexpasport={eq.has_texpasport} hasBack={eq.has_texpasport_back} />
                  )}
                </div>
                <EquipmentDialog types={types} functions={functions} works={catalog?.data ?? []} equipment={eq} compact admin />
              </li>
            ))}
          </ul>
        </Card>
      )}

      <HistoryCard subjectType="user" subjectId={u.id} />
    </div>
  );
}

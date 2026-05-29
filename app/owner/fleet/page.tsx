import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, Badge, StatusBadge } from "@/components/ui";
import { listImplements, listOwnerTractors, listServices, pickArray } from "@/lib/services";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { AddTractorDialog } from "./AddTractorDialog";

export const dynamic = "force-dynamic";

export default async function FleetList() {
  await requireRole("owner");
  const [t, locale, tractorsRes, services, implementsList] = await Promise.all([
    getT(),
    getLocale(),
    listOwnerTractors(),
    listServices(),
    listImplements(),
  ]);
  const tractors = pickArray(tractorsRes);
  return (
    <div>
      <PageHeader
        title={t.owner.fleet.title}
        subtitle={`${tractors.length}`}
        actions={<AddTractorDialog services={services} implementsList={implementsList} />}
      />

      {tractors.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-sm text-[var(--muted)] mb-4">{t.owner.fleet.noFleetHint}</p>
          <AddTractorDialog services={services} implementsList={implementsList} />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {tractors.map((tr) => (
            <Card key={tr.id}>
              <div className="h-32 relative bg-[var(--primary)]">
                <div className="absolute top-3 right-3">
                  <StatusBadge status={tr.status} />
                </div>
                <div className="absolute bottom-3 left-3 text-white">
                  <div className="font-semibold">
                    {tr.make} {tr.model}
                  </div>
                  <div className="text-xs opacity-80">
                    {tr.horsepower ? `${tr.horsepower} HP` : "—"} · {tr.year ?? "—"}
                  </div>
                </div>
              </div>
              <div className="p-4 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {tr.services.slice(0, 5).map((s) => (
                    <Badge key={s.id}>{tService(t, s.slug, s.name)}</Badge>
                  ))}
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--muted)]">{t.owner.fleet.hourly}</span>
                  <span className="font-semibold">
                    {tr.rates.hourly ? fmtMoney(tr.rates.hourly, undefined, locale) : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--muted)]">{t.owner.fleet.perHectare}</span>
                  <span className="font-semibold">
                    {tr.rates.per_hectare ? fmtMoney(tr.rates.per_hectare, undefined, locale) : "—"}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>{t.owner.fleet.operator}</span>
                  <span className="font-medium text-[var(--foreground)]">
                    {tr.operator?.name ?? t.owner.fleet.unassigned}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>{t.owner.fleet.serviceRadius}</span>
                  <span className="font-medium text-[var(--foreground)]">
                    {tr.location.service_radius_km ? `${tr.location.service_radius_km} km` : "—"}
                  </span>
                </div>
                <Link href={`/owner/fleet/${tr.id}`} className="btn btn-outline btn-sm w-full mt-2">
                  {t.common.open}
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

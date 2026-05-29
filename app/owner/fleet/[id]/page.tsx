import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Stat, StatusBadge, Field, Avatar, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { getOwnerTractor } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { TractorActions } from "./TractorActions";

export const dynamic = "force-dynamic";

export default async function TractorDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("owner");
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;
  let tractor;
  try {
    tractor = await getOwnerTractor(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/owner/fleet" className="hover:text-[var(--foreground)]">
          {t.owner.tractor.back}
        </Link>
      </div>
      <PageHeader
        title={`${tractor.make} ${tractor.model}`}
        subtitle={`${tractor.horsepower ? `${tractor.horsepower} HP · ` : ""}${tractor.year ?? "—"} · ${tractor.registration_number ?? "—"}`}
        actions={<TractorActions tractorId={tractor.id} />}
      />

      <div className="grid sm:grid-cols-4 gap-4 mb-6">
        <Stat label={t.owner.tractor.status} value={<StatusBadge status={tractor.status} />} />
        <Stat
          label={t.owner.tractor.hourlyRate}
          value={tractor.rates.hourly ? fmtMoney(tractor.rates.hourly, undefined, locale) : "—"}
        />
        <Stat
          label={t.owner.tractor.perHectare}
          value={
            tractor.rates.per_hectare ? fmtMoney(tractor.rates.per_hectare, undefined, locale) : "—"
          }
        />
        <Stat
          label={t.owner.tractor.rating}
          value={`★ ${tractor.rating_avg.toFixed(1)}`}
          hint={`${tractor.rating_count} ${t.common.reviews}`}
        />
      </div>

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          <Card>
            <CardHeader title={t.owner.tractor.location} />
            <div className="p-3">
              <MapView
                height={260}
                markers={[
                  {
                    x: 50,
                    y: 45,
                    label: tractor.make,
                    tone: "primary",
                    pulse: tractor.status === "busy",
                  },
                ]}
                caption={
                  tractor.location.lat && tractor.location.lng
                    ? `lat ${tractor.location.lat}, lng ${tractor.location.lng}`
                    : t.common.locationUnknown
                }
              />
            </div>
          </Card>

          {tractor.description && (
            <Card>
              <CardHeader title={t.owner.tractor.description} />
              <div className="p-5 text-sm whitespace-pre-wrap">{tractor.description}</div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t.owner.tractor.specs} />
            <div className="p-5 grid grid-cols-2 gap-4">
              <Field label={t.owner.tractor.make} value={tractor.make} />
              <Field label={t.owner.tractor.model} value={tractor.model} />
              <Field label={t.owner.tractor.year} value={tractor.year ?? "—"} />
              <Field label={t.owner.tractor.hp} value={tractor.horsepower ?? "—"} />
              <Field label={t.owner.tractor.reg} value={tractor.registration_number ?? "—"} />
              <Field
                label={t.owner.tractor.radius}
                value={tractor.location.service_radius_km ? `${tractor.location.service_radius_km} km` : "—"}
              />
            </div>
            <div className="px-5 pb-5">
              <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-2">
                {t.owner.tractor.servicesLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tractor.services.map((s) => (
                  <Badge key={s.id}>{tService(t, s.slug, s.name)}</Badge>
                ))}
              </div>
              <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-2 mt-4">
                {t.owner.tractor.implementsLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tractor.implements.map((i) => (
                  <Badge key={i.id} tone="gray">
                    {i.name}
                  </Badge>
                ))}
                {tractor.implements.length === 0 && (
                  <span className="text-xs text-[var(--muted)]">{t.owner.tractor.noImplements}</span>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t.owner.tractor.operatorLabel} />
            <div className="p-5">
              {tractor.operator ? (
                <div className="flex items-center gap-3">
                  <Avatar name={tractor.operator.name} color="#1f6b3a" />
                  <div>
                    <div className="font-medium">{tractor.operator.name}</div>
                    <div className="text-xs text-[var(--muted)]">
                      ★ {tractor.operator.rating_avg.toFixed(1)} · {tractor.operator.phone ?? "—"}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-[var(--muted)]">{t.owner.tractor.noOperator}</div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

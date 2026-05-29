"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, StatusBadge, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { fmtMoney } from "@/lib/format";
import { useLocale, useT } from "@/components/LocaleProvider";
import { tBillingUnit, tService } from "@/lib/i18n";
import { submitBooking } from "./actions";
import type { Farm, Service, Tractor } from "@/lib/api-types";

const TODAY_PLUS_2 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().slice(0, 10);
};

export function BookForm({
  farms,
  services,
  tractors,
}: {
  farms: Farm[];
  services: Service[];
  tractors: Tractor[];
}) {
  const t = useT();
  const { locale } = useLocale();
  const [serviceId, setServiceId] = useState<number>(services[0]?.id ?? 0);
  const [farmId, setFarmId] = useState<number>(farms[0]?.id ?? 0);
  const [date, setDate] = useState(TODAY_PLUS_2());
  const [hectares, setHectares] = useState<number>(farms[0]?.size_hectares ?? 1);
  const [hours, setHours] = useState<number>(4);
  const [notes, setNotes] = useState("");
  const [tractorId, setTractorId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const farm = useMemo(() => farms.find((f) => f.id === farmId), [farms, farmId]);
  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);

  const available = useMemo(
    () =>
      tractors
        .filter((t) => t.status === "available")
        .filter((t) => !service || t.services.some((s) => s.id === service.id)),
    [tractors, service],
  );

  const picked = available.find((tr) => tr.id === tractorId);

  const estTotal = useMemo(() => {
    if (!picked) {
      if (service?.billing_unit === "per_hectare") return (service.suggested_rate ?? 0) * hectares;
      if (service?.billing_unit === "per_hour") return (service?.suggested_rate ?? 0) * hours;
      return service?.suggested_rate ?? 0;
    }
    if (service?.billing_unit === "per_hectare" && picked.rates.per_hectare)
      return picked.rates.per_hectare * hectares;
    if (service?.billing_unit === "per_hour" && picked.rates.hourly)
      return picked.rates.hourly * hours;
    return picked.rates.daily ?? 0;
  }, [picked, service, hectares, hours]);

  function onSubmit() {
    setError(null);
    if (!service || !farm) {
      setError(t.farmer.book.pickServiceAndFarm);
      return;
    }
    startTransition(async () => {
      const res = await submitBooking({
        farm_id: farm.id,
        service_id: service.id,
        scheduled_for: date,
        tractor_id: tractorId ?? null,
        estimated_hectares: hectares,
        estimated_hours: hours,
        notes: notes || null,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.push(`/farmer/bookings/${res.bookingId}`);
    });
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4">
      <div className="space-y-4">
        <Card>
          <CardHeader title={t.farmer.book.step1} />
          <div className="p-5 space-y-5">
            <div>
              <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.farmer.book.service}
              </label>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {services.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    onClick={() => setServiceId(s.id)}
                    className={`p-3 rounded-lg border text-left text-xs font-medium transition-colors ${
                      serviceId === s.id
                        ? "border-[var(--primary)] bg-[#eaf2e6] text-[var(--primary)]"
                        : "border-[var(--border)] hover:bg-[#f0f3ec]"
                    }`}
                  >
                    <div className="text-sm font-semibold">{tService(t, s.slug, s.name)}</div>
                    <div className="text-[10px] text-[var(--muted)] mt-1">
                      {tBillingUnit(t, s.billing_unit)} · {fmtMoney(s.suggested_rate, undefined, locale)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.farmer.book.field}
                </label>
                <select
                  className="input mt-1.5"
                  value={farmId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setFarmId(id);
                    const f = farms.find((x) => x.id === id);
                    if (f) setHectares(f.size_hectares);
                  }}
                >
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} · {f.size_hectares} {t.common.hectares}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.farmer.book.preferredDate}
                </label>
                <input
                  type="date"
                  className="input mt-1.5"
                  min={new Date().toISOString().slice(0, 10)}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.farmer.book.estHectares}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0.1}
                  className="input mt-1.5"
                  value={hectares}
                  onChange={(e) => setHectares(parseFloat(e.target.value) || 0)}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.farmer.book.estHours}
                </label>
                <input
                  type="number"
                  step={1}
                  min={1}
                  max={240}
                  className="input mt-1.5"
                  value={hours}
                  onChange={(e) => setHours(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.farmer.book.notesForOp}
                </label>
                <textarea
                  className="input mt-1.5 min-h-[80px]"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.farmer.book.notesPlaceholder}
                />
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title={t.farmer.book.step2}
            subtitle={t.farmer.book.availableHint(available.length)}
          />
          <div className="divide-soft">
            <button
              type="button"
              onClick={() => setTractorId(null)}
              className={`w-full text-left p-4 flex items-center gap-4 ${
                tractorId === null ? "bg-[#eaf2e6]" : "hover:bg-[#f6f8f3]"
              }`}
            >
              <div className="w-14 h-14 rounded-lg border border-dashed flex items-center justify-center text-2xl">
                ?
              </div>
              <div className="flex-1">
                <div className="font-semibold">{t.farmer.book.letPlatform}</div>
                <div className="text-xs text-[var(--muted)]">{t.farmer.book.ownersWillRespond}</div>
              </div>
              <div
                className={`w-5 h-5 rounded-full border-2 ${
                  tractorId === null
                    ? "border-[var(--primary)] bg-[var(--primary)]"
                    : "border-[var(--border)]"
                }`}
              />
            </button>
            {available.map((tr) => {
              const isPicked = tractorId === tr.id;
              return (
                <button
                  type="button"
                  key={tr.id}
                  onClick={() => setTractorId(tr.id)}
                  className={`w-full text-left p-4 flex items-center gap-4 transition-colors ${
                    isPicked ? "bg-[#eaf2e6]" : "hover:bg-[#f6f8f3]"
                  }`}
                >
                  <div className="w-14 h-14 rounded-lg shrink-0 bg-[var(--primary)]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <div className="font-semibold">
                        {tr.make} {tr.model}
                      </div>
                      <StatusBadge status={tr.status} />
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {tr.horsepower ? `${tr.horsepower} HP · ` : ""}
                      {tr.year ?? ""} · {t.farmer.book.ownedBy} {tr.owner.name}
                    </div>
                    <div className="mt-1.5 flex gap-1.5 flex-wrap">
                      {tr.services.slice(0, 4).map((s) => (
                        <Badge key={s.id} tone={s.id === serviceId ? "green" : "gray"}>
                          {tService(t, s.slug, s.name)}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    {tr.rates.hourly && (
                      <div className="font-semibold text-sm">
                        {fmtMoney(tr.rates.hourly, undefined, locale)} / {t.common.perHour}
                      </div>
                    )}
                    {tr.rates.per_hectare && (
                      <div className="text-[var(--muted)]">
                        {fmtMoney(tr.rates.per_hectare, undefined, locale)} / {t.common.hectares}
                      </div>
                    )}
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 ${
                      isPicked
                        ? "border-[var(--primary)] bg-[var(--primary)]"
                        : "border-[var(--border)]"
                    }`}
                  />
                </button>
              );
            })}
            {available.length === 0 && (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                {t.farmer.book.noMatches}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t.farmer.book.whereTitle} subtitle={farm?.name} />
          <div className="p-3">
            <MapView
              height={220}
              markers={[
                { x: 50, y: 50, label: farm?.name, tone: "primary", pulse: true },
              ]}
              caption={
                farm?.latitude && farm?.longitude
                  ? `lat ${farm.latitude}, lng ${farm.longitude}`
                  : t.common.fieldCoords
              }
            />
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader title={t.farmer.book.step3} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.service}</span>
              <span className="font-medium">
                {tService(t, service?.slug, service?.name)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.field}</span>
              <span className="font-medium">{farm?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.hectares}</span>
              <span className="font-medium">
                {hectares} {t.common.hectares}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.farmer.book.preferredDate}</span>
              <span className="font-medium">{date}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.tractor}</span>
              <span className="font-medium">
                {picked ? `${picked.make} ${picked.model}` : t.farmer.book.ownerAssigned}
              </span>
            </div>
            <div className="border-t pt-3 mt-3 flex justify-between items-baseline">
              <span className="text-[var(--muted)]">{t.farmer.book.estimatedTotal}</span>
              <span className="text-2xl font-semibold">{fmtMoney(estTotal, undefined, locale)}</span>
            </div>
            <p className="text-xs text-[var(--muted)]">{t.farmer.book.finalLockedHint}</p>
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
            <button
              onClick={onSubmit}
              disabled={pending}
              className="btn btn-primary w-full mt-3 disabled:opacity-50"
            >
              {pending ? t.common.submitting : t.farmer.book.requestBooking}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon } from "@/components/ui";
import { StepDots, StepTitle, SummaryRow, WizardBar } from "@/components/Wizard";
import { tService } from "@/lib/i18n";
import type { Farm, TractorService } from "@/lib/api-types";
import { addDays, dateRange, trimNum, ymd } from "@/lib/tractor";
import { createJobAction } from "../actions";

// MapLibre is client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => <div className="h-[240px] w-full animate-pulse rounded-xl bg-[var(--border-soft)]" />,
});

const MAX_WINDOW_DAYS = 60;

/** The app's 5-step order (tractor_order_screen.dart): work, where, when, price, review. */
export function TractorOrderWizard({
  works: allWorks,
  farms,
  initialWork = null,
  group = null,
}: {
  works: TractorService[];
  farms: Farm[];
  /** Preselected work (from the request form): starts on "where". */
  initialWork?: TractorService | null;
  /** Only this group's works (parent slug), with a way back to all. */
  group?: string | null;
}) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const [showAll, setShowAll] = useState(false);
  const grouped = group && !showAll ? allWorks.filter((s) => s.parent_slug === group) : [];
  const works = grouped.length > 0 ? grouped : allWorks;
  const [step, setStep] = useState(initialWork ? 2 : 1);
  const [work, setWork] = useState<TractorService | null>(initialWork);
  const [farmId, setFarmId] = useState<number | null>(farms[0]?.id ?? null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [ha, setHa] = useState(farms[0]?.size_hectares != null ? trimNum(farms[0].size_hectares) : "");
  const today = ymd(new Date());
  const yearAhead = addDays(today, 365);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [min, setMin] = useState(initialWork ? trimNum(Math.round(initialWork.reference_price_per_ha * 0.85)) : "");
  const [max, setMax] = useState(initialWork ? trimNum(Math.round(initialWork.reference_price_per_ha * 1.15)) : "");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const farm = farms.find((f) => f.id === farmId) ?? null;
  const hectares = Number(ha.replace(",", "."));
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));

  function pickWork(w: TractorService) {
    setWork(w);
    // The range starts around the typical price.
    setMin(trimNum(Math.round(w.reference_price_per_ha * 0.85)));
    setMax(trimNum(Math.round(w.reference_price_per_ha * 1.15)));
    setStep(2);
  }

  function next() {
    setError(null);
    if (step === 1 && !work) return;
    if (step === 2) {
      if (!farm && !pin) return setError(j.needFarmOrPin);
      if (!(hectares > 0)) return setError(j.needHectares);
    }
    if (step === 3 && (!from || !to)) return setError(j.needWindow);
    if (step < 5) return setStep(step + 1);
    start(async () => {
      const r = await createJobAction({
        category_id: work!.category_id,
        ...(farm ? { farm_id: farm.id } : { location_lat: pin!.lat, location_lng: pin!.lng }),
        hectares,
        window_start: from,
        window_end: to,
        price_min_per_ha: num(min),
        price_max_per_ha: num(max),
        notes: notes.trim() || null,
      });
      if (!r.ok) return setError(r.message);
      router.push(`/bookings/${r.id}`);
    });
  }

  let pane: React.ReactNode;
  if (step === 1) {
    pane = (
      <>
        <StepTitle>{j.stepWork}</StepTitle>
        <div className="grid grid-cols-2 gap-2 min-[700px]:grid-cols-3">
          {works.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => pickWork(s)}
              className={`card p-3 text-left transition hover:border-[var(--primary)] ${work?.id === s.id ? "!bg-[var(--primary-soft)]" : ""}`}
            >
              <div className="font-bold">{tService(t, s.slug, s.name)}</div>
              <div className="mt-0.5 text-[13px] text-[var(--muted)]">{j.referencePrice(trimNum(s.reference_price_per_ha))}</div>
            </button>
          ))}
        </div>
        {grouped.length > 0 && (
          <button type="button" onClick={() => setShowAll(true)} className="text-sm font-semibold text-[var(--primary)] hover:underline">
            {j.allWorks}
          </button>
        )}
      </>
    );
  } else if (step === 2) {
    pane = (
      <>
        <StepTitle>{j.stepWhere}</StepTitle>
        {farms.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setFarmId(f.id);
              setPin(null);
              setHa(f.size_hectares != null ? trimNum(f.size_hectares) : "");
            }}
            className={`card flex w-full items-center gap-3 p-3 text-left ${farmId === f.id ? "!bg-[var(--primary-soft)]" : ""}`}
          >
            <Icon name="map" className="text-[var(--primary)]" />
            <span className="flex-1 font-semibold">{f.name}</span>
            {f.size_hectares != null && <span className="text-sm text-[var(--muted)]">{trimNum(f.size_hectares)} {t.common.hectares}</span>}
          </button>
        ))}
        <p className="text-sm text-[var(--muted)]">{farms.length ? j.orPickOnMap : j.pickOnMap}</p>
        <div className="overflow-hidden rounded-xl">
          <FarmMap
            mode="point"
            height={240}
            initialPoint={pin}
            center={farm ? { lat: farm.latitude, lng: farm.longitude } : (pin ?? { lat: 40.4, lng: 47.7 })}
            zoom={farm || pin ? 11 : 6}
            onPoint={(p) => {
              setPin(p);
              if (p) setFarmId(null);
            }}
          />
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{j.hectares}</span>
          <input className="input" inputMode="decimal" value={ha} onChange={(e) => setHa(e.target.value)} />
        </label>
        {farm?.size_hectares != null && <p className="text-sm text-[var(--muted)]">{j.hectaresHint}</p>}
      </>
    );
  } else if (step === 3) {
    pane = (
      <>
        <StepTitle>{j.stepWhen}</StepTitle>
        <p className="text-sm text-[var(--muted)]">{j.windowHint}</p>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{j.windowFrom}</span>
            <input
              type="date"
              className="input"
              min={today}
              max={yearAhead}
              value={from}
              onChange={(e) => {
                const v = e.target.value;
                setFrom(v);
                // Keep the end inside the window (at most 60 days).
                if (v && (!to || to < v || to > addDays(v, MAX_WINDOW_DAYS - 1))) setTo(addDays(v, 6));
              }}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{j.windowTo}</span>
            <input
              type="date"
              className="input"
              min={from || today}
              max={from ? addDays(from, MAX_WINDOW_DAYS - 1) : yearAhead}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
        </div>
      </>
    );
  } else if (step === 4) {
    pane = (
      <>
        <StepTitle>{j.stepPrice}</StepTitle>
        <p className="text-sm text-[var(--muted)]">{j.referencePrice(trimNum(work!.reference_price_per_ha))}</p>
        <Card className="space-y-3 p-4">
          <div className="font-bold">{j.priceRange}</div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{j.priceMin}</span>
              <input className="input" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{j.priceMax}</span>
              <input className="input" inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} />
            </label>
          </div>
          <p className="text-sm text-[var(--muted)]">{j.priceHint}</p>
        </Card>
      </>
    );
  } else {
    pane = (
      <>
        <StepTitle>{j.stepReview}</StepTitle>
        <Card className="p-4">
          <SummaryRow icon="leaf" label={j.stepWork} value={tService(t, work!.slug, work!.name)} />
          <SummaryRow icon="map" label={j.farm} value={farm?.name ?? j.pickOnMap} />
          <SummaryRow icon="resize" label={j.area} value={`${ha} ${t.common.hectares}`} />
          <SummaryRow icon="calendar" label={j.window} value={dateRange(from, to, locale)} />
          <SummaryRow icon="cash" label={j.priceRange} value={`${min}–${max} ₼/${t.common.hectares}`} />
        </Card>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{j.notes}</span>
          <textarea className="input min-h-[80px]" placeholder={j.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      </>
    );
  }

  return (
    <div className="mx-auto max-w-[720px]">
      <StepDots step={step} total={5} />
      <div key={step} className="mt-2 space-y-3">
        {pane}
      </div>
      {error && <p className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
      <WizardBar
        onBack={step > 1 ? () => setStep(step - 1) : undefined}
        nextLabel={step < 5 ? t.common.next : j.submit}
        nextIcon={step < 5 ? "chevronForward" : "send"}
        onNext={next}
        disabled={step === 1 && !work}
        loading={pending}
      />
    </div>
  );
}

"use client";

import { fmtAmount } from "@/lib/format";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { DateRangeField } from "@/components/DateRangeField";
import { Icon, IconButton } from "@/components/ui";
import { WizardBar } from "@/components/Wizard";
import { tService } from "@/lib/i18n";
import type { Farm, TractorService } from "@/lib/api-types";
import { servicePhoto } from "@/lib/photos";
import { reverseGeocode } from "@/lib/geocode";
import { addDays, shortRange, trimNum, ymd } from "@/lib/tractor";
import { createJobAction } from "../actions";
import { EMPTY_PLACE, PlacePicker, type AdHocPlace } from "./PlacePicker";

const MAX_WINDOW_DAYS = 60;

type When = "now" | "week" | "next" | "pick";

/**
 * Ordering tractor work, on one screen (KISS): what, how big, when, then
 * "Göndər · X ₼". The price is the work's typical one, fixed: the first
 * tractor owner to take the job works for it (first come, first served).
 */
export function TractorOrderWizard({
  works,
  farms,
  initialWork = null,
  group = null,
  prefill = null,
}: {
  works: TractorService[];
  farms: Farm[];
  /** Preselected work (a season card, an old request link). */
  initialWork?: TractorService | null;
  /** Or the first work of this group (parent slug). */
  group?: string | null;
  /** From a Köməkçi card ("Dəyiş"): its farm, size and dates. */
  prefill?: { farmId?: number | null; ha?: string | null; from?: string | null; to?: string | null } | null;
}) {
  const t = useT();
  const j = t.tractorJob;
  const z = t.tarla;
  const k = t.simple;
  const { locale } = useLocale();
  const router = useRouter();
  const groups = Array.from(new Map(works.map((s) => [s.parent_slug ?? "", s.parent_name ?? s.parent_slug ?? ""])).entries());
  const [work, setWork] = useState<TractorService | null>(initialWork ?? works.find((s) => s.parent_slug === group) ?? works[0] ?? null);
  const [chip, setChip] = useState<string>(work?.parent_slug ?? groups[0]?.[0] ?? "");
  const prefFarm = prefill?.farmId != null ? (farms.find((f) => f.id === prefill.farmId) ?? null) : null;
  const [farmId, setFarmId] = useState<number | null>(prefill && prefill.farmId === null ? null : (prefFarm ?? farms[0])?.id ?? null);
  // "+ Yeni yer": a place for this order only, kept while switching chips.
  const [place, setPlace] = useState<AdHocPlace>(EMPTY_PLACE);
  const [ha, setHa] = useState(prefill?.ha ?? ((prefFarm ?? farms[0])?.size_hectares != null ? trimNum((prefFarm ?? farms[0])!.size_hectares) : ""));
  const today = ymd(new Date());
  const [when, setWhen] = useState<When>(prefill?.from ? "pick" : "week");
  const [from, setFrom] = useState(prefill?.from ?? "");
  const [to, setTo] = useState(prefill?.to ?? prefill?.from ?? "");
  const [notes, setNotes] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const farm = farms.find((f) => f.id === farmId) ?? null;
  const hectares = Number(ha.replace(",", "."));
  // Today, the next 7 days, the 7 after them, or the farmer's own dates.
  const later = addDays(today, 7);
  const window: [string, string] | null =
    when === "now"
      ? [today, today]
      : when === "week"
        ? [today, addDays(today, 6)]
        : when === "next"
          ? [later, addDays(later, 6)]
          : from && to
            ? [from, to]
            : null;
  // What the job costs: the typical price × hectares, as the server fixes it.
  const total = work && hectares > 0 ? Math.round(work.reference_price_per_ha * hectares * 100) / 100 : null;

  function stepHa(delta: number) {
    const next = Math.max(0.5, (hectares > 0 ? hectares : 0) + delta);
    setHa(trimNum(Math.round(next * 10) / 10));
  }

  function send() {
    setError(null);
    if (!work) return;
    const pin = place.pin;
    if (!farm && !pin) return setError(j.needFarmOrPin);
    if (!(hectares > 0)) return setError(j.needHectares);
    if (!window) return setError(j.needWindow);
    start(async () => {
      // A new place gets a readable name: the search result, else the address there.
      const address = farm ? null : (place.name ?? (await reverseGeocode(pin!, locale)).address ?? k.pinnedPlace);
      const r = await createJobAction({
        category_id: work.category_id,
        ...(farm
          ? { farm_id: farm.id }
          : {
              location_lat: pin!.lat,
              location_lng: pin!.lng,
              location_address: address?.slice(0, 255) ?? null,
              location_boundary: place.boundary,
            }),
        hectares,
        window_start: window[0],
        window_end: window[1],
        notes: notes.trim() || null,
      });
      if (!r.ok) return setError(r.message);
      router.push(`/bookings/${r.id}`);
    });
  }

  const whenOptions: { key: When; label: string; sub?: string }[] = [
    { key: "now", label: k.now, sub: shortRange(today, today, locale) },
    { key: "week", label: k.thisWeek, sub: shortRange(today, addDays(today, 6), locale) },
    { key: "next", label: k.nextWeek, sub: shortRange(later, addDays(later, 6), locale) },
    { key: "pick", label: k.pickDates },
  ];

  return (
    <div className="mx-auto max-w-[720px] space-y-6">
      {/* 1. What */}
      <section className="space-y-3">
        <Question title={k.whatNeeded} />
        {/* The group first (Şumlama, Səpin…), then its works as photos. */}
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar min-[600px]:mx-0 min-[600px]:px-0">
          {groups.map(([slug, name]) => (
            <button
              key={slug}
              type="button"
              aria-pressed={chip === slug}
              onClick={() => {
                setChip(slug);
                const first = works.find((s) => (s.parent_slug ?? "") === slug);
                if (first && work?.parent_slug !== slug) setWork(first);
              }}
              className={`shrink-0 inline-flex h-10 items-center rounded-full border px-4 text-[15px] font-bold ${
                chip === slug ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]" : "border-[var(--border)] bg-[var(--card)]"
              }`}
            >
              {tService(t, slug, name)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2.5 min-[600px]:grid-cols-4">
          {works.filter((s) => (s.parent_slug ?? "") === chip).map((s) => {
            const on = work?.id === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setWork(s)}
                aria-pressed={on}
                className={`press relative h-[112px] overflow-hidden rounded-[18px] bg-[var(--auth-green)] text-left ${
                  on ? "outline outline-[3px] outline-offset-2 outline-[var(--primary)]" : ""
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={servicePhoto(s)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                <span className="absolute inset-x-0 bottom-0 h-[70px] bg-[linear-gradient(0deg,var(--photo-fade),rgba(20,24,14,0))]" aria-hidden />
                {on && (
                  <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                    <Icon name="check" size={15} />
                  </span>
                )}
                <span className="absolute inset-x-2.5 bottom-2 text-white">
                  <span className="block truncate text-[15px] font-extrabold leading-tight">{tService(t, s.slug, s.name)}</span>
                  <span className="block text-xs opacity-90">{t.tarla.avgPerHa(fmtAmount(s.reference_price_per_ha))}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Where and how big */}
      <section className="space-y-3">
        <Question title={k.areaQ} />
        <PlacePicker
          farms={farms}
          farmId={farmId}
          onFarm={(f) => {
            setFarmId(f?.id ?? null);
            if (f) setHa(f.size_hectares != null ? trimNum(f.size_hectares) : "");
          }}
          place={place}
          onPlace={setPlace}
          onArea={(n) => setHa(trimNum(n))}
        />
        <div className="card flex items-center gap-2.5 py-3 pl-4 pr-3">
          <label className="min-w-0 flex-1">
            <span className="block text-xs font-bold text-[var(--muted)]">{z.area}</span>
            <span className="flex items-baseline gap-1">
              <input
                className="display min-w-[2ch] bg-transparent text-[26px] outline-none"
                style={{ width: `${Math.max(ha.length, 1) + 0.6}ch` }}
                inputMode="decimal"
                aria-label={j.hectares}
                value={ha}
                onChange={(e) => setHa(e.target.value)}
              />
              <span className="display text-[26px]">ha</span>
            </span>
          </label>
          <IconButton icon="minus" label={z.less} onClick={() => stepHa(-1)} />
          <IconButton icon="plus" label={z.more} tone="primary" onClick={() => stepHa(1)} />
        </div>
      </section>

      {/* 3. When */}
      <section className="space-y-3">
        <Question title={k.whenQ} />
        <div className="card divide-soft overflow-hidden" role="radiogroup" aria-label={k.whenQ}>
          {whenOptions.map((o) => (
            <button
              key={o.key}
              type="button"
              role="radio"
              aria-checked={when === o.key}
              onClick={() => setWhen(o.key)}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-[var(--border-soft)]"
            >
              <Icon name={when === o.key ? "radioOn" : "radioOff"} size={22} className={when === o.key ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
              <span className="flex-1 text-[15px] font-bold">{o.label}</span>
              {o.sub && <span className="text-sm text-[var(--muted)]">{o.sub}</span>}
            </button>
          ))}
        </div>
        {when === "pick" && (
          // One field, two taps: the first day, then the last (60 days at most).
          <DateRangeField
            from={from || null}
            to={to || null}
            onChange={(r) => {
              setFrom(r.from);
              setTo(r.to);
            }}
            min={today}
            max={addDays(today, 365)}
            maxSpanDays={MAX_WINDOW_DAYS}
            ariaLabel={k.pickDates}
          />
        )}
      </section>

      {/* The price per hectare; the total rides on the send button. */}
      {work && (
        <div className="space-y-1.5 rounded-[18px] bg-[var(--surface-2)] px-4 py-3.5 text-[14px]">
          <p className="font-bold">{k.usualPrice(fmtAmount(work.reference_price_per_ha))}</p>
          <p className="flex items-start gap-2 text-[13px] font-semibold text-[var(--subtle)]">
            <Icon name="shield" size={17} className="shrink-0 text-[var(--green)]" />
            {k.howItWorks}
          </p>
        </div>
      )}

      {noteOpen ? (
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{j.notes}</span>
          <textarea className="input min-h-[80px]" placeholder={j.notesPlaceholder} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>
      ) : (
        <button type="button" onClick={() => setNoteOpen(true)} className="text-link text-sm">
          {k.addNote}
        </button>
      )}

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <WizardBar nextLabel={total != null ? k.sendTotal(fmtAmount(total)) : k.send} nextIcon="send" onNext={send} disabled={!work} loading={pending} />
    </div>
  );
}

function Question({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="pb-1">
      <h2 className="display text-[30px]">{title}</h2>
      {sub && <p className="mt-1.5 text-sm text-[var(--muted)]">{sub}</p>}
    </div>
  );
}

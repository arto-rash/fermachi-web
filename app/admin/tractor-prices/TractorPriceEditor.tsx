"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Card, Icon } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { TractorService } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { servicePhoto } from "@/lib/photos";
import { shrinkImage } from "@/lib/image-resize";
import { uploadImageAction } from "@/app/profile/actions";
import { saveFuelPriceAction, saveTractorServiceAction } from "../approvals/actions";
import { Checkbox } from "@/components/Checkbox";

type Draft = { ref: string; fuel: string; op: string; active: boolean; months: number[] };
const draftOf = (s: TractorService): Draft => ({
  ref: trimNum(s.reference_price_per_ha),
  fuel: trimNum(s.fuel_l_per_ha),
  op: s.operator_rate_per_ha == null ? "" : trimNum(s.operator_rate_per_ha),
  active: s.is_active ?? true,
  months: [...(s.season_months ?? [])].sort((a, b) => a - b),
});
const num = (v: string) => Number(v.replace(",", "."));

/** One row per work; a row saves on its own, so a typo never touches the rest. */
export function TractorPriceEditor({ services, fuelPrice }: { services: TractorService[]; fuelPrice: number }) {
  const t = useT();
  const A = t.adminTractor;
  return (
    <div className="space-y-4">
      <FuelPrice initial={fuelPrice} />
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-[var(--border)] text-left text-[var(--muted)]">
              <th className="px-4 py-3 font-medium">{A.work}</th>
              <th className="px-2 py-3 font-medium">{A.refPrice}</th>
              <th className="px-2 py-3 font-medium">{A.fuel}</th>
              <th className="px-2 py-3 font-medium">{A.opRate}</th>
              <th className="px-2 py-3 font-medium">{A.active}</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {services.map((s) => (
              <Row key={s.id} service={s} label={tService(t, s.slug, s.name)} />
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Row({ service, label }: { service: TractorService; label: string }) {
  const t = useT();
  const router = useRouter();
  const [d, setD] = useState<Draft>(() => draftOf(service));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  // A new price moves the open jobs too, unless unticked.
  const [applyOpen, setApplyOpen] = useState(true);
  const [openUpdated, setOpenUpdated] = useState(0);
  const initial = draftOf(service);
  const dirty = JSON.stringify(d) !== JSON.stringify(initial);
  const priceChanged = num(d.ref) !== num(initial.ref);

  function save() {
    setError(null);
    start(async () => {
      const r = await saveTractorServiceAction(service.id, {
        reference_price_per_ha: num(d.ref),
        fuel_l_per_ha: num(d.fuel),
        operator_rate_per_ha: d.op.trim() === "" ? null : num(d.op),
        is_active: d.active,
        season_months: d.months,
        apply_to_open_jobs: priceChanged && applyOpen,
      });
      if (!r.ok) return setError(r.message);
      setOpenUpdated(r.openJobsUpdated ?? 0);
      setSaved(true);
      router.refresh();
    });
  }

  const input = (k: "ref" | "fuel" | "op") => (
    <input
      className="input h-10 w-24"
      inputMode="decimal"
      value={d[k]}
      onChange={(e) => {
        setSaved(false);
        setD({ ...d, [k]: e.target.value });
      }}
    />
  );

  const toggleMonth = (m: number) => {
    setSaved(false);
    setD({ ...d, months: d.months.includes(m) ? d.months.filter((x) => x !== m) : [...d.months, m].sort((a, b) => a - b) });
  };

  return (
    <>
    <tr className={d.active ? "" : "opacity-60"}>
      <td className="px-4 pb-1 pt-3 font-medium">
        <div className="flex items-center gap-3">
          <PhotoPicker service={service} label={label} onError={setError} />
          <span>{label}</span>
        </div>
        {error && <div className="text-xs font-normal text-[var(--danger)]">{error}</div>}
      </td>
      <td className="px-2 py-2">{input("ref")}</td>
      <td className="px-2 py-2">{input("fuel")}</td>
      <td className="px-2 py-2">{input("op")}</td>
      <td className="px-2 py-2">
        <Checkbox
          ariaLabel={t.adminTractor.active}
          checked={d.active}
          onChange={(on) => {
            setSaved(false);
            setD({ ...d, active: on });
          }}
        />
      </td>
      <td className="px-4 py-2 text-right">
        {dirty ? (
          <div className="flex flex-col items-end gap-2">
            {priceChanged && (
              <Checkbox size={18} checked={applyOpen} onChange={setApplyOpen} label={<span className="whitespace-nowrap text-xs">{t.adminTractor.applyOpen}</span>} />
            )}
            <button type="button" disabled={pending} onClick={save} className="btn btn-primary btn-sm disabled:opacity-50">
              {t.common.save}
            </button>
          </div>
        ) : saved ? (
          <span className="inline-flex items-center gap-1 text-xs text-[var(--primary)]">
            <Icon name="checkCircle" size={14} />
            {openUpdated > 0 ? `${t.adminTractor.saved} · ${t.adminTractor.openUpdated(openUpdated)}` : t.adminTractor.saved}
          </span>
        ) : null}
      </td>
    </tr>
    {/* The months it is in season: the home row "Mövsümün işləri". */}
    <tr className={`!border-t-0 ${d.active ? "" : "opacity-60"}`}>
      <td colSpan={6} className="px-4 pb-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-bold text-[var(--muted)]">{t.tarla.seasonMonths}</span>
          {t.tarla.months.map((name, i) => {
            const m = i + 1;
            const on = d.months.includes(m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() => toggleMonth(m)}
                className={`h-7 min-w-10 rounded-full border px-2 text-xs font-bold ${
                  on ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]" : "border-[var(--border)] bg-[var(--card)] text-[var(--muted)]"
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </td>
    </tr>
    </>
  );
}

/** The work's photo: uploaded (saved at once) or the apps' bundled one. */
function PhotoPicker({ service, label, onError }: { service: TractorService; label: string; onError: (m: string | null) => void }) {
  const t = useT();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  function save(image_url: string | null) {
    const r = saveTractorServiceAction(service.id, { image_url });
    return r;
  }

  function pick(file: File) {
    onError(null);
    start(async () => {
      try {
        const fd = new FormData();
        fd.append("file", await shrinkImage(file));
        const up = await uploadImageAction(fd);
        if (!up.ok) return onError(up.message);
        const r = await save(up.url);
        if (!r.ok) return onError(r.message);
        router.refresh();
      } finally {
        if (fileRef.current) fileRef.current.value = "";
      }
    });
  }

  return (
    <span className="relative flex shrink-0 items-center gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => fileRef.current?.click()}
        aria-label={`${t.tarla.uploadPhoto}: ${label}`}
        title={t.tarla.uploadPhoto}
        className={`relative h-11 w-11 overflow-hidden rounded-[12px] ${pending ? "opacity-50" : ""}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={servicePhoto(service)} alt="" className="h-full w-full object-cover" />
        <span className="absolute bottom-0.5 right-0.5 grid h-5 w-5 place-items-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
          <Icon name="camera" size={11} />
        </span>
      </button>
      {service.image_url && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              onError(null);
              const r = await save(null);
              if (!r.ok) return onError(r.message);
              router.refresh();
            })
          }
          aria-label={t.tarla.removePhoto}
          title={t.tarla.removePhoto}
          className="grid h-7 w-7 place-items-center rounded-full text-[var(--muted)] hover:bg-[var(--border-soft)]"
        >
          <Icon name="close" size={14} />
        </button>
      )}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) pick(f);
        }}
      />
    </span>
  );
}

function FuelPrice({ initial }: { initial: number }) {
  const t = useT();
  const router = useRouter();
  const [v, setV] = useState(trimNum(initial));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Card className="flex flex-wrap items-end gap-3 p-4">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">{t.adminTractor.fuelPrice}</span>
        <input
          className="input w-32"
          inputMode="decimal"
          value={v}
          onChange={(e) => {
            setSaved(false);
            setV(e.target.value);
          }}
        />
      </label>
      <button
        type="button"
        disabled={pending || v === trimNum(initial)}
        onClick={() =>
          start(async () => {
            setError(null);
            const r = await saveFuelPriceAction(num(v));
            if (!r.ok) return setError(r.message);
            setSaved(true);
            router.refresh();
          })
        }
        className="btn btn-primary disabled:opacity-50"
      >
        {t.common.save}
      </button>
      {saved && <span className="text-sm text-[var(--primary)]">{t.adminTractor.saved}</span>}
      {error && <span className="text-sm text-[var(--danger)]">{error}</span>}
    </Card>
  );
}

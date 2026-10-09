"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Card, Icon } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { TractorService } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { saveFuelPriceAction, saveTractorServiceAction } from "../approvals/actions";

type Draft = { ref: string; fuel: string; op: string; active: boolean };
const draftOf = (s: TractorService): Draft => ({
  ref: trimNum(s.reference_price_per_ha),
  fuel: trimNum(s.fuel_l_per_ha),
  op: s.operator_rate_per_ha == null ? "" : trimNum(s.operator_rate_per_ha),
  active: s.is_active ?? true,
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
  const initial = draftOf(service);
  const dirty = JSON.stringify(d) !== JSON.stringify(initial);

  function save() {
    setError(null);
    start(async () => {
      const r = await saveTractorServiceAction(service.id, {
        reference_price_per_ha: num(d.ref),
        fuel_l_per_ha: num(d.fuel),
        operator_rate_per_ha: d.op.trim() === "" ? null : num(d.op),
        is_active: d.active,
      });
      if (!r.ok) return setError(r.message);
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

  return (
    <tr className={d.active ? "" : "opacity-60"}>
      <td className="px-4 py-2 font-medium">
        {label}
        {error && <div className="text-xs font-normal text-[var(--danger)]">{error}</div>}
      </td>
      <td className="px-2 py-2">{input("ref")}</td>
      <td className="px-2 py-2">{input("fuel")}</td>
      <td className="px-2 py-2">{input("op")}</td>
      <td className="px-2 py-2">
        <input
          type="checkbox"
          aria-label={t.adminTractor.active}
          checked={d.active}
          onChange={(e) => {
            setSaved(false);
            setD({ ...d, active: e.target.checked });
          }}
          className="h-5 w-5 accent-[var(--primary)]"
        />
      </td>
      <td className="px-4 py-2 text-right">
        {dirty ? (
          <button type="button" disabled={pending} onClick={save} className="btn btn-primary btn-sm disabled:opacity-50">
            {t.common.save}
          </button>
        ) : saved ? (
          <span className="inline-flex items-center gap-1 text-xs text-[var(--primary)]">
            <Icon name="checkCircle" size={14} />
            {t.adminTractor.saved}
          </span>
        ) : null}
      </td>
    </tr>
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

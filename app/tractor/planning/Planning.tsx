"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, pillClass } from "@/components/ui";
import { fmtAmount, fmtMoney, MONTHS_SHORT_TABLE } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { OwnerPlanning, PlanningService } from "@/lib/api-types";
import { tractorLabel, trimNum } from "@/lib/tractor";

const FUEL_KEY = "fermachi.planning.fuel";
const SHARE_KEY = "fermachi.planning.share";

/** The colours of the demand bars (mine, won by others, open) and last year's marker. */
const C = { mine: "var(--primary)", others: "var(--muted-soft)", open: "var(--amber)", last: "var(--foreground)" };

/** Read a number from this browser (may be blocked: private mode, previews). */
function stored(key: string): number | null {
  try {
    const v = window.localStorage.getItem(key);
    return v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v);
  } catch {
    return null;
  }
}
function store(key: string, v: number) {
  try {
    window.localStorage.setItem(key, String(v));
  } catch {
    /* per-browser convenience only */
  }
}

/** What a hectare nets at this fuel price (price − fuel − operator − commission). */
function netAt(s: PlanningService, fuelPrice: number) {
  const fuel = Math.round(s.fuel_l_per_ha * fuelPrice * 100) / 100;
  return { fuel, net: Math.round((s.price_per_ha - fuel - s.operator_per_ha - s.commission_per_ha) * 100) / 100 };
}

/**
 * The app's planning screen (planning_screen.dart): a year, the economics of
 * each work with my own fuel price, demand by month, a "win X%" forecast and
 * how full each tractor is.
 */
export function Planning({ plan, years }: { plan: OwnerPlanning; years: number[] }) {
  const t = useT();
  const p = t.planning;
  const { locale } = useLocale();
  const months = MONTHS_SHORT_TABLE[locale];
  const [fuelPrice, setFuelPrice] = useState(String(plan.fuel_price_per_l));
  const [share, setShare] = useState(20);
  const [work, setWork] = useState(plan.services[0]?.category_id ?? null);

  // This browser's own fuel price and share, if set before.
  useEffect(() => {
    const f = stored(FUEL_KEY);
    const s = stored(SHARE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restoring a saved preference once
    if (f != null) setFuelPrice(String(f));
    if (s != null) setShare(Math.min(100, Math.max(0, s)));
  }, []);

  const fuel = Number(fuelPrice.replace(",", ".")) || 0;
  const service = plan.services.find((s) => s.category_id === work) ?? plan.services[0];

  // The year's forecast: my committed ha plus my share of open demand, per month, over every work.
  const forecast = useMemo(() => {
    const ha = Array(12).fill(0) as number[];
    const net = Array(12).fill(0) as number[];
    for (const s of plan.services) {
      const n = netAt(s, fuel).net;
      for (let m = 0; m < 12; m++) {
        const h = s.demand.mine[m] + (s.demand.open[m] * share) / 100;
        ha[m] += h;
        net[m] += h * n;
      }
    }
    return { ha, net, totalHa: ha.reduce((a, b) => a + b, 0), totalNet: net.reduce((a, b) => a + b, 0) };
  }, [plan.services, fuel, share]);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {years.map((y) => (
          <Link key={y} href={`/tractor/planning?year=${y}`} className={pillClass(y === plan.year)} scroll={false}>
            {y}
          </Link>
        ))}
      </div>

      {/* What a hectare earns, per work. */}
      <Card className="p-4">
        <div className="mb-3 flex flex-wrap items-end gap-3">
          <div className="flex-1 font-bold">{p.perHa}</div>
          <label className="block">
            <span className="mb-1 block text-xs text-[var(--muted)]">{p.fuelPrice}</span>
            <input
              className="input h-10 w-28"
              inputMode="decimal"
              value={fuelPrice}
              onChange={(e) => {
                setFuelPrice(e.target.value);
                const v = Number(e.target.value.replace(",", "."));
                if (!Number.isNaN(v)) store(FUEL_KEY, v);
              }}
            />
          </label>
        </div>
        {/* Phones: one stacked row per work, as in the app. */}
        <ul className="divide-y divide-[var(--border)] sm:hidden">
          {plan.services.map((s) => {
            const e = netAt(s, fuel);
            return (
              <li key={s.category_id} className="py-2">
                <div className="flex items-baseline gap-2">
                  <span className="flex-1 font-medium">{tService(t, s.slug, s.name)}</span>
                  <span className={`font-bold tabular-nums ${e.net < 0 ? "text-[var(--danger)]" : "text-[var(--primary)]"}`}>{fmtAmount(e.net)} ₼</span>
                </div>
                <div className="text-xs text-[var(--muted)]">
                  {p.price} {trimNum(s.price_per_ha)} · {p.fuel} −{trimNum(e.fuel)} · {p.operator} −{trimNum(s.operator_per_ha)} · {p.commission} −
                  {trimNum(s.commission_per_ha)}
                </div>
                {s.my_price_per_ha == null && <div className="text-xs text-[var(--muted)]">{p.usingReference}</div>}
              </li>
            );
          })}
        </ul>
        <div className="hidden sm:block">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[var(--muted)]">
                <th className="py-2 font-medium" />
                <th className="py-2 text-right font-medium">{p.price}</th>
                <th className="py-2 text-right font-medium">{p.fuel}</th>
                <th className="py-2 text-right font-medium">{p.operator}</th>
                <th className="py-2 text-right font-medium">{p.commission}</th>
                <th className="py-2 text-right font-medium">{p.net}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {plan.services.map((s) => {
                const e = netAt(s, fuel);
                return (
                  <tr key={s.category_id}>
                    <td className="py-2 font-medium">
                      {tService(t, s.slug, s.name)}
                      {s.my_price_per_ha == null && <div className="text-xs font-normal text-[var(--muted)]">{p.usingReference}</div>}
                    </td>
                    <td className="py-2 text-right tabular-nums">{trimNum(s.price_per_ha)}</td>
                    <td className="py-2 text-right tabular-nums">−{trimNum(e.fuel)}</td>
                    <td className="py-2 text-right tabular-nums">−{trimNum(s.operator_per_ha)}</td>
                    <td className="py-2 text-right tabular-nums">−{trimNum(s.commission_per_ha)}</td>
                    <td className={`py-2 text-right font-bold tabular-nums ${e.net < 0 ? "text-[var(--danger)]" : "text-[var(--primary)]"}`}>
                      {fmtAmount(e.net)} ₼
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Demand near my tractors, by month. */}
      {service && (
        <Card className="p-4">
          <div className="mb-3 font-bold">{p.demand}</div>
          {plan.services.length > 1 && (
            <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
              {plan.services.map((s) => (
                <button key={s.category_id} type="button" onClick={() => setWork(s.category_id)} className={pillClass(s.category_id === service.category_id, true)}>
                  {tService(t, s.slug, s.name)}
                </button>
              ))}
            </div>
          )}
          <DemandChart s={service} months={months} />
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
            <Legend color={C.mine} label={p.mine} />
            <Legend color={C.others} label={p.others} />
            <Legend color={C.open} label={p.open} />
            <Legend color={C.last} label={p.lastYear} line />
          </div>
        </Card>
      )}

      {/* If I win X% of what's open. */}
      <Card className="space-y-3 p-4">
        <div className="font-bold">{p.forecast}</div>
        <label className="block">
          <span className="mb-1 block text-sm">{p.share(String(share))}</span>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={share}
            onChange={(e) => {
              setShare(Number(e.target.value));
              store(SHARE_KEY, Number(e.target.value));
            }}
            style={{ "--range-fill": `${share}%` } as React.CSSProperties}
            className="w-full"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-[var(--border-soft)] p-3">
            <div className="text-xs text-[var(--muted)]">{p.forecastHa}</div>
            <div className="text-xl font-extrabold tabular-nums">{trimNum(Math.round(forecast.totalHa))} ha</div>
          </div>
          <div className="rounded-xl bg-[var(--primary-soft)] p-3">
            <div className="text-xs text-[var(--muted)]">{p.forecastNet}</div>
            <div className="text-xl font-extrabold tabular-nums text-[var(--primary)]">{fmtMoney(Math.round(forecast.totalNet), undefined, locale)}</div>
          </div>
        </div>
        <Bars values={forecast.net} months={months} format={(v) => fmtMoney(Math.round(v), undefined, locale)} />
      </Card>

      {/* How full each tractor is. */}
      <Card className="space-y-3 p-4">
        <div className="font-bold">{p.capacity}</div>
        {plan.tractors.map((tr) => (
          <div key={tr.id}>
            <div className="mb-1 flex items-baseline gap-2 text-sm">
              <span className="flex-1 font-medium">{tractorLabel(tr)}</span>
              <span className="text-xs text-[var(--muted)]">
                {p.perMonth(trimNum(tr.capacity_per_month))}
                {tr.ha_per_day_estimated && ` (${p.estimated})`}
              </span>
            </div>
            <div className="grid grid-cols-12 gap-1">
              {tr.booked.map((b, m) => {
                const pct = tr.capacity_per_month > 0 ? Math.min(1, b / tr.capacity_per_month) : 0;
                return (
                  <div key={m} title={`${months[m]}: ${trimNum(b)} / ${trimNum(tr.capacity_per_month)} ha`} className="text-center">
                    <div className="relative h-10 overflow-hidden rounded-md bg-[var(--border-soft)]">
                      <div className="absolute inset-x-0 bottom-0 bg-[var(--primary)]" style={{ height: `${pct * 100}%` }} />
                    </div>
                    <div className="mt-0.5 text-[10px] text-[var(--muted)]">{months[m]}</div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function Legend({ color, label, line = false }: { color: string; label: string; line?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={line ? "h-0.5 w-3" : "h-2.5 w-2.5 rounded-sm"} style={{ background: color }} />
      {label}
    </span>
  );
}

/** Stacked monthly bars (mine, won by others, open) with last year as a tick. */
function DemandChart({ s, months }: { s: PlanningService; months: string[] }) {
  const t = useT();
  const d = s.demand;
  const total = d.mine.map((v, m) => v + d.won_by_others[m] + d.open[m]);
  const max = Math.max(1, ...total, ...d.last_year);
  if (total.every((v) => v === 0) && d.last_year.every((v) => v === 0)) {
    return <p className="py-6 text-center text-sm text-[var(--muted)]">{t.planning.noDemand}</p>;
  }
  return (
    <div className="grid grid-cols-12 items-end gap-1.5" style={{ height: 180 }}>
      {months.map((label, m) => (
        <div
          key={m}
          className="flex h-full flex-col items-stretch justify-end"
          title={`${label}: ${trimNum(d.mine[m])} / ${trimNum(d.won_by_others[m])} / ${trimNum(d.open[m])} · ${trimNum(d.last_year[m])}`}
        >
          {total[m] > 0 && <div className="mb-0.5 text-center text-[10px] tabular-nums text-[var(--muted)]">{trimNum(Math.round(total[m]))}</div>}
          <div className="relative flex-1">
            <div className="absolute inset-x-0 bottom-0 flex flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(total[m] / max) * 100}%` }}>
              {[
                [d.mine[m], C.mine],
                [d.won_by_others[m], C.others],
                [d.open[m], C.open],
              ].map(([v, c], i) =>
                (v as number) > 0 ? <div key={i} style={{ height: `${((v as number) / (total[m] || 1)) * 100}%`, background: c as string }} /> : null,
              )}
            </div>
            {d.last_year[m] > 0 && (
              <div className="absolute inset-x-0 h-0.5" style={{ bottom: `${(d.last_year[m] / max) * 100}%`, background: C.last }} />
            )}
          </div>
          <div className="mt-1 text-center text-[10px] text-[var(--muted)]">{label}</div>
        </div>
      ))}
    </div>
  );
}

/** A plain bar per month (the forecast's income). */
function Bars({ values, months, format }: { values: number[]; months: string[]; format: (v: number) => string }) {
  const max = Math.max(1, ...values);
  return (
    <div className="grid grid-cols-12 items-end gap-1.5" style={{ height: 120 }}>
      {values.map((v, m) => (
        <div key={m} className="flex h-full flex-col justify-end" title={`${months[m]}: ${format(v)}`}>
          <div className="relative flex-1">
            <div className="absolute inset-x-0 bottom-0 rounded-t-md bg-[var(--primary)]" style={{ height: `${(Math.max(0, v) / max) * 100}%` }} />
          </div>
          <div className="mt-1 text-center text-[10px] text-[var(--muted)]">{months[m]}</div>
        </div>
      ))}
    </div>
  );
}

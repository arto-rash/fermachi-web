"use client";
// OFFERS (disabled): unused since 21 Oct 2026 (first come, first served; see TakeJob.tsx).

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Sheet } from "@/components/Sheet";
import { pillClass } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Booking, JobOffer } from "@/lib/api-types";
import { dateRange, ymd, trimNum } from "@/lib/tractor";
import { saveOfferAction } from "../actions";

/**
 * Send (or change) an offer. It opens filled in (the first free tractor, its
 * price for the work, its first free days), so usually it's one tap.
 */
export function OfferSheet({
  job,
  referencePrice,
  canDrive,
  drivesSelf = false,
  existing,
  open,
  onClose,
}: {
  job: Booking;
  referencePrice: number | null;
  /** An approved operator can drive the tractor themselves. */
  canDrive: boolean;
  /** They drive their own tractor: offers start as "I'll drive it myself". */
  drivesSelf?: boolean;
  existing?: JobOffer | null;
  open: boolean;
  onClose: () => void;
}) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const tractors = job.matching_equipment ?? [];
  const firstFree = tractors.find((e) => e.free) ?? null;
  const priceFor = (id: number | null) => {
    const r = tractors.find((e) => e.id === id)?.rate ?? tractors.find((e) => e.rate != null)?.rate ?? null;
    return r != null ? trimNum(r) : referencePrice != null ? trimNum(referencePrice) : "";
  };
  const [tractor, setTractor] = useState<number | null>(existing?.equipment?.id ?? firstFree?.id ?? null);
  const [price, setPrice] = useState(existing ? trimNum(existing.price_per_ha) : priceFor(firstFree?.id ?? null));
  const today = ymd(new Date());
  const first = job.window_start && job.window_start > today ? job.window_start : today;
  const last = job.window_end ?? undefined;
  const [from, setFrom] = useState(existing?.start_date ?? firstFree?.suggested_start ?? "");
  const [to, setTo] = useState(existing?.end_date ?? firstFree?.suggested_end ?? "");
  const [more, setMore] = useState(false);
  const pick = (id: number) => {
    setTractor(id);
    const e = tractors.find((x) => x.id === id);
    setPrice(priceFor(id));
    if (e?.suggested_start) setFrom(e.suggested_start);
    if (e?.suggested_end) setTo(e.suggested_end);
  };
  const total = Number(price.replace(",", ".")) * (job.estimated_hectares ?? 0);
  const [self, setSelf] = useState(existing?.self_operated ?? (canDrive && drivesSelf));
  const [note, setNote] = useState(existing?.note ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function save() {
    if (!tractor || !from || !to || !price.trim()) return;
    setError(null);
    start(async () => {
      const r = await saveOfferAction(
        job.id,
        {
          equipment_id: tractor,
          price_per_ha: Number(price.replace(",", ".")),
          start_date: from,
          end_date: to,
          self_operated: self,
          note: note.trim() || null,
        },
        existing?.id,
      );
      if (!r.ok) return setError(r.message);
      onClose();
      router.refresh();
    });
  }

  return (
    <Sheet open={open} onClose={onClose} title={existing ? j.editOffer : j.sendOffer}>
      <div className="space-y-4">
        <p className="text-sm text-[var(--muted)]">
          {tService(t, job.category?.slug, job.category?.name)} · {trimNum(job.estimated_hectares)} {t.common.hectares}
        </p>
        <div>
          <div className="mb-2 text-sm font-semibold">{j.offerTractor}</div>
          {!tractors.some((e) => e.free) && <p className="mb-2 text-sm text-[var(--muted)]">{j.noFreeTractor}</p>}
          <div className="flex flex-wrap gap-2">
            {tractors.map((e) => (
              <button
                key={e.id}
                type="button"
                disabled={!e.free}
                onClick={() => pick(e.id)}
                className={`${pillClass(tractor === e.id)} disabled:opacity-50`}
              >
                {e.free ? e.name : `${e.name} · ${j.tractorBusy}`}
              </button>
            ))}
          </div>
          {/* The days this tractor is already taken, to pick around. */}
          {(tractors.find((e) => e.id === tractor)?.busy ?? []).length > 0 && (
            <p className="mt-2 text-sm text-[var(--amber)]">
              {j.busyDays(
                tractors
                  .find((e) => e.id === tractor)!
                  .busy!.map((r) => dateRange(r.start, r.end, locale))
                  .join(", "),
              )}
            </p>
          )}
        </div>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{j.offerPrice}</span>
          <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <div>
          <div className="mb-1 text-sm font-medium">{j.offerDates}</div>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              aria-label={j.windowFrom}
              className="input"
              min={first}
              max={last}
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                if (!to || to < e.target.value) setTo(e.target.value);
              }}
            />
            <input type="date" aria-label={j.windowTo} className="input" min={from || first} max={last} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
        {canDrive && (
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={self} onChange={(e) => setSelf(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
            {j.selfOperated}
          </label>
        )}
        {Number.isFinite(total) && total > 0 && (
          <p className="text-sm font-semibold">{t.simple.offerTotal(trimNum(Math.round(total)))}</p>
        )}
        {more || note ? (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">{j.offerNote}</span>
            <textarea className="input min-h-[64px]" value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        ) : (
          <button type="button" onClick={() => setMore(true)} className="text-link text-sm">
            {t.simple.addNote}
          </button>
        )}
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        <button type="button" onClick={save} disabled={pending || !tractor || !from || !to} className="btn btn-primary w-full justify-center disabled:opacity-50">
          {existing ? j.editOffer : j.sendOffer}
        </button>
      </div>
    </Sheet>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { DateTimePicker } from "@/components/DateTimePicker";
import { useT } from "@/components/LocaleProvider";
import { Card } from "@/components/ui";
import type { AuctionEvent } from "@/lib/api-types";
import { createSaleAction, publishSaleAction, updateSaleAction } from "./actions";

/** An ISO time as the picker's local "YYYY-MM-DDTHH:mm". */
function toLocal(iso: string | null | undefined, fallback: Date): string {
  const d = iso ? new Date(iso) : fallback;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

/**
 * Create or edit a sale (auction event). Times are entered in the admin's
 * local time and sent as ISO, so the server never guesses a timezone. A draft
 * can be published from here; publishing asks once more, inline.
 */
export function SaleForm({ sale }: { sale?: AuctionEvent }) {
  const t = useT();
  const s = t.admin.sales;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirming, setConfirming] = useState(false);

  // A new sale defaults to two weeks out, opening at 10:00, first lot at 12:00.
  const [defaults] = useState(() => {
    const open = new Date();
    open.setDate(open.getDate() + 14);
    open.setHours(10, 0, 0, 0);
    const close = new Date(open);
    close.setHours(12, 0, 0, 0);
    return { open, close };
  });
  const [title, setTitle] = useState(sale?.title ?? "");
  const [description, setDescription] = useState(sale?.description ?? "");
  const [location, setLocation] = useState(sale?.location ?? "");
  const [startsAt, setStartsAt] = useState(toLocal(sale?.starts_at, defaults.open));
  const [endsAt, setEndsAt] = useState(toLocal(sale?.ends_at, defaults.close));
  const [gap, setGap] = useState(String(sale?.lot_interval_seconds ?? 60));
  const [inspection, setInspection] = useState(sale?.inspection_note ?? "");
  const isDraft = !sale || sale.status === "draft";

  const save = () => {
    setError(null);
    setSaved(false);
    if (new Date(endsAt) < new Date(startsAt)) {
      setError(s.endsAfterStart);
      return;
    }
    const body = {
      title: title.trim(),
      description: description.trim() || null,
      location: location.trim() || null,
      starts_at: new Date(startsAt).toISOString(),
      ends_at: new Date(endsAt).toISOString(),
      lot_interval_seconds: Number(gap) || 0,
      inspection_note: inspection.trim() || null,
    };
    start(async () => {
      const r = sale ? await updateSaleAction(sale.id, body) : await createSaleAction(body);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      if (sale) {
        setSaved(true);
        router.refresh();
      } else {
        router.push(`/admin/auctions/sales/${r.id}`);
      }
    });
  };

  const publish = () => {
    if (!sale) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    start(async () => {
      const r = await publishSaleAction(sale.id);
      setConfirming(false);
      if (!r.ok) setError(r.message);
      else router.refresh();
    });
  };

  const field = "w-full rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-2.5 text-sm";
  const label = "mb-1 block text-sm font-medium";

  return (
    <Card className="space-y-4 p-5">
      <div>
        <label className={label} htmlFor="sale-title">{s.fTitle}</label>
        <input id="sale-title" value={title} onChange={(e) => setTitle(e.target.value)} className={field} maxLength={160} required />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className={label}>{s.fStartsAt}</span>
          <DateTimePicker value={startsAt} onChange={setStartsAt} />
        </div>
        <div>
          <span className={label}>{s.fEndsAt}</span>
          <DateTimePicker value={endsAt} onChange={setEndsAt} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="sale-interval">{s.fInterval}</label>
          <input
            id="sale-interval"
            type="number"
            min={0}
            max={3600}
            value={gap}
            onChange={(e) => setGap(e.target.value)}
            className={field}
          />
          <p className="mt-1 text-xs text-[var(--muted)]">{s.fIntervalHint}</p>
        </div>
        <div>
          <label className={label} htmlFor="sale-location">{s.fLocation}</label>
          <input id="sale-location" value={location} onChange={(e) => setLocation(e.target.value)} className={field} maxLength={160} />
        </div>
      </div>
      <div>
        <label className={label} htmlFor="sale-inspection">{s.fInspection}</label>
        <input
          id="sale-inspection"
          value={inspection}
          onChange={(e) => setInspection(e.target.value)}
          placeholder={s.fInspectionHint}
          className={field}
          maxLength={255}
        />
      </div>
      <div>
        <label className={label} htmlFor="sale-description">{s.fDescription}</label>
        <textarea
          id="sale-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className={field}
          maxLength={4000}
        />
      </div>

      {error && (
        <div className="rounded-lg border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--red)]">
          {error}
        </div>
      )}
      {confirming && (
        <div className="rounded-lg bg-[var(--amber-soft)] px-3 py-2 text-sm text-[var(--amber)]">{s.publishConfirm}</div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={save} disabled={pending || !title.trim()} className="btn btn-primary">
          {s.save}
        </button>
        {sale && isDraft && (
          <button type="button" onClick={publish} disabled={pending} className={`btn ${confirming ? "btn-primary" : "btn-outline"}`}>
            {s.publish}
          </button>
        )}
        {confirming && (
          <button type="button" onClick={() => setConfirming(false)} className="btn btn-ghost">
            {t.common.cancel}
          </button>
        )}
        {saved && <span className="text-sm font-medium text-[var(--primary)]">{s.saved}</span>}
      </div>
    </Card>
  );
}

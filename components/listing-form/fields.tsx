"use client";

/**
 * The pieces of the listing form that both the member wizard and the admin
 * page render. Only the auction blocks live here, because they are the ones
 * that mirror StoreListingRequest's `auction.*` rules and would otherwise drift
 * between two copies. Everything else stays where it was.
 *
 * These are uncontrolled fields submitted by name, so a parent only has to put
 * them inside its own <form> and read them back in parseBody.
 */

import { useRef, useState } from "react";
import type { useT } from "@/components/LocaleProvider";
import { shrinkImage } from "@/lib/image-resize";
import { tComponent, tLotGrade, tLotGradeHint, tRating } from "@/lib/i18n";
import type { AuctionEvent, ConditionRating, LotGrade } from "@/lib/api-types";

// Durations a seller can pick, mirroring config/marketplace.auction.durations.
export const AUCTION_DURATIONS = [3, 5, 7, 10, 14];
export const LOT_GRADES: LotGrade[] = ["reparable", "parts", "scrap"];
// The key components a lot's condition report rates (mirrors the API).
export const CONDITION_COMPONENTS = ["engine", "transmission", "hydraulics", "undercarriage", "cab_electrics", "tyres"] as const;
export const CONDITION_RATINGS: ConditionRating[] = ["works", "repair", "broken", "unknown"];

type T = ReturnType<typeof useT>;

/** A field label that reads like the mobile app: sentence case, semibold. */
export function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      {children}
    </label>
  );
}

export function Input({
  name,
  label,
  ...rest
}: { name: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Labeled label={label}>
      <input name={name} className="input" {...rest} />
    </Labeled>
  );
}

/** Three markets buy three different things, so the lot says which it is in. */
export function LotGradeField({ t, value, onChange }: { t: T; value: LotGrade; onChange: (g: LotGrade) => void }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold">{t.auction.grade}</span>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {LOT_GRADES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => onChange(g)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
              value === g ? "border-[var(--primary)] bg-[var(--primary-soft)]" : "border-[var(--border)] hover:bg-[var(--border-soft)]"
            }`}
          >
            <span className="block text-sm font-semibold">{tLotGrade(t, g)}</span>
            <span className="block text-[11px] text-[var(--muted)]">{tLotGradeHint(t, g)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export type AuctionDefaults = {
  starting_price?: number | null;
  reserve_price?: number | null;
  buy_now_price?: number | null;
  duration_days?: number | null;
  scheduled_start_at?: string | null;
};

/**
 * Starting price, hidden reserve, buy-now, and either a sale to fall in or a
 * clock of its own. `startsNote` is the one line that differs between the two
 * callers: a member waits for approval, an admin's lot is live at once.
 */
export function AuctionFields({
  t,
  sales,
  eventId,
  onEventChange,
  defaults,
  startsNote,
}: {
  t: T;
  sales: AuctionEvent[];
  eventId: string;
  onEventChange: (id: string) => void;
  defaults?: AuctionDefaults | null;
  startsNote: string;
}) {
  const inSale = eventId !== "";

  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] p-4">
      {sales.length > 0 && (
        <Labeled label={t.auction.saleTitle}>
          <select value={eventId} onChange={(e) => onEventChange(e.target.value)} className="input">
            <option value="">{t.auction.form.duration}</option>
            {sales.map((sale) => (
              <option key={sale.id} value={String(sale.id)}>
                {sale.title}
              </option>
            ))}
          </select>
          {inSale && <p className="mt-1 text-[11px] text-[var(--muted)]">{t.auction.closesInOrder}</p>}
        </Labeled>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          name="auction_starting_price"
          label={t.auction.form.startingPrice}
          type="number"
          step="1"
          min={5}
          required
          defaultValue={defaults?.starting_price ?? undefined}
        />
        <Input
          name="auction_reserve_price"
          label={t.auction.form.reservePrice}
          type="number"
          step="1"
          min={5}
          defaultValue={defaults?.reserve_price ?? undefined}
        />
      </div>
      <p className="text-[11px] text-[var(--muted)]">{t.auction.form.reserveHint}</p>
      <div>
        <Input
          name="auction_buy_now_price"
          label={t.auction.buyNowPrice}
          type="number"
          step="1"
          min={5}
          defaultValue={defaults?.buy_now_price ?? undefined}
        />
        <p className="mt-1 text-[11px] text-[var(--muted)]">{t.auction.buyNowHint}</p>
      </div>
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${inSale ? "hidden" : ""}`}>
        <Labeled label={t.auction.form.duration}>
          <select name="auction_duration_days" defaultValue={defaults?.duration_days ?? 7} className="input">
            {AUCTION_DURATIONS.map((d) => (
              <option key={d} value={d}>
                {t.auction.form.days(d)}
              </option>
            ))}
          </select>
        </Labeled>
        <Labeled label={t.auction.form.scheduledStart}>
          <input
            name="auction_scheduled_start_at"
            type="datetime-local"
            className="input"
            defaultValue={defaults?.scheduled_start_at ? defaults.scheduled_start_at.slice(0, 16) : undefined}
          />
          <p className="mt-1 text-[11px] text-[var(--muted)]">{t.auction.form.scheduledHint}</p>
        </Labeled>
      </div>
      <p className="text-[11px] text-[var(--muted)]">{t.auction.form.commissionNote}</p>
      <p className="text-[11px] text-[var(--muted)]">{startsNote}</p>
    </div>
  );
}

/**
 * What a buyer who cannot come and look is buying. The brief calls this the
 * buyer's assurance, so the seller fills it in.
 */
export function ConditionReport({
  t,
  attr,
  condition,
}: {
  t: T;
  attr: (key: string) => string | number | undefined;
  condition: Record<string, string>;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-[var(--border)] p-4">
      <div className="text-sm font-semibold">{t.auction.machine}</div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Input name="make" label={t.auction.make} defaultValue={attr("make")} />
        <Input name="model" label={t.auction.model} defaultValue={attr("model")} />
        <Input
          name="year"
          label={t.auction.year}
          type="number"
          min={1950}
          max={new Date().getFullYear() + 1}
          defaultValue={attr("year")}
        />
        <Input name="hours" label={t.auction.hours} type="number" min={0} defaultValue={attr("hours")} />
        <Input name="serial_number" label={t.auction.serialNumber} defaultValue={attr("serial_number")} />
      </div>
      <Labeled label={t.auction.maintenance}>
        <textarea
          name="maintenance_history"
          className="input min-h-[72px]"
          placeholder={t.common.optional}
          defaultValue={attr("maintenance_history")}
        />
      </Labeled>
      <div>
        <span className="mb-1.5 block text-sm font-semibold">{t.auction.condition}</span>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {CONDITION_COMPONENTS.map((component) => (
            <Labeled key={component} label={tComponent(t, component)}>
              <select name={`condition_${component}`} defaultValue={condition[component] ?? ""} className="input">
                <option value="">–</option>
                {CONDITION_RATINGS.map((r) => (
                  <option key={r} value={r}>
                    {tRating(t, r)}
                  </option>
                ))}
              </select>
            </Labeled>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Image picker: uploads the chosen file through the upload server action (which
 * forwards it to the API), shows a preview, and also accepts a pasted URL as a
 * fallback. The resolved URL is lifted up via `onChange` and submitted in the
 * hidden `photo_url` field. File APIs are only touched in this client component.
 */
export function ImageField({
  t,
  value,
  onChange,
  onUpload,
}: {
  t: T;
  value: string;
  onChange: (url: string) => void;
  onUpload: (formData: FormData) => Promise<
    { ok: true; url: string } | { ok: false; message: string }
  >;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleFile(file: File) {
    setErr(null);
    setUploading(true);
    try {
      const fd = new FormData();
      // Phone photos are several MB; the upload transport caps well below that.
      fd.append("file", await shrinkImage(file));
      const r = await onUpload(fd);
      if (r.ok) onChange(r.url);
      else setErr(r.message);
    } catch {
      setErr(t.owner.fleet.uploadFailed);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
        {t.owner.fleet.photoLabel}
      </span>
      <div className="flex items-start gap-3">
        <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 border border-[var(--border)] bg-[var(--border-soft)] flex items-center justify-center">
          {value ? (
            // Plain <img> on purpose – avoids next/image remote-host config.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-[10px] text-[var(--muted)] text-center px-1">
              {t.card.noPhoto}
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="btn btn-outline btn-sm disabled:opacity-50"
            >
              {uploading ? t.owner.fleet.photoUploading : t.owner.fleet.photoUpload}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="btn btn-ghost btn-sm"
              >
                {t.owner.fleet.photoRemove}
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t.owner.fleet.photoUrlPh}
            aria-label={t.owner.fleet.photoUrlLabel}
            className="input"
          />
          <p className="text-[11px] text-[var(--muted)]">{t.owner.fleet.photoHint}</p>
          {err && <p className="text-[11px] text-[var(--danger)]">{err}</p>}
        </div>
      </div>
    </div>
  );
}

/**
 * Optional single product video. Upload a file (stored + returned as a hosted
 * URL), lifted via `onChange` and submitted in the hidden `video_url` field.
 * Previews with a muted <video> thumbnail.
 */

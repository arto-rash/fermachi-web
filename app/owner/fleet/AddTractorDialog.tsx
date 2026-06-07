"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { addTractorAction } from "./actions";
import { tListingType } from "@/lib/i18n";
import type { Category, PriceUnit } from "@/lib/api-types";

const PRICE_UNITS: PriceUnit[] = [
  "per_hour",
  "per_day",
  "per_hectare",
  "per_trip",
  "per_item",
  "per_kg",
];

export function AddListingDialog({ categories }: { categories: Category[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 0);
  const category = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );
  const type = category?.type ?? "rental";
  const isGoods = type === "goods";

  function onSubmit(formData: FormData) {
    start(async () => {
      const r = await addTractorAction(formData);
      if (!r.ok) setError(r.message);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary">
        {t.owner.fleet.add}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">{t.owner.fleet.dialogTitle}</h3>
              <button onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>
            <form action={onSubmit} className="p-5 space-y-3">
              {/* Hidden type, derived from the selected category. */}
              <input type="hidden" name="type" value={type} />

              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.owner.fleet.categoryLabel}
                </label>
                <select
                  name="category_id"
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="input mt-1.5"
                  required
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} · {tListingType(t, c.type)}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                name="title"
                label={t.owner.fleet.titleLabel}
                required
                placeholder={t.owner.fleet.titlePh}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  name="price"
                  label={t.owner.fleet.priceLabel}
                  type="number"
                  step="0.01"
                  min={0}
                />
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.owner.fleet.priceUnitLabel}
                  </label>
                  <select
                    name="price_unit"
                    defaultValue={category?.default_price_unit ?? "per_hour"}
                    key={category?.id ?? "none"}
                    className="input mt-1.5"
                  >
                    {PRICE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.owner.fleet.statusLabel}
                </label>
                <select name="status" defaultValue="available" className="input mt-1.5">
                  <option value="available">{t.status.available}</option>
                  <option value="busy">{t.status.busy}</option>
                  <option value="maintenance">{t.status.maintenance}</option>
                  <option value="inactive">{t.status.inactive}</option>
                </select>
              </div>

              {isGoods ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    name="quantity_available"
                    label={t.owner.fleet.quantityLabel}
                    type="number"
                    step="1"
                    min={0}
                  />
                  <Input name="unit" label={t.owner.fleet.unitLabel} maxLength={32} />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <Input
                      name="current_lat"
                      label={t.owner.fleet.latLabel}
                      type="number"
                      step="0.000001"
                    />
                    <Input
                      name="current_lng"
                      label={t.owner.fleet.lngLabel}
                      type="number"
                      step="0.000001"
                    />
                    <Input
                      name="service_radius_km"
                      label={t.owner.fleet.radiusLabel}
                      type="number"
                      min={1}
                      max={500}
                    />
                  </div>
                  {type === "rental" && (
                    <Input
                      name="horsepower"
                      label={t.owner.fleet.hpLabel}
                      type="number"
                      min={10}
                      max={800}
                    />
                  )}
                </>
              )}

              <label className="block">
                <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.owner.fleet.descLabel}
                </span>
                <textarea
                  name="description"
                  className="input mt-1.5 min-h-[60px]"
                  placeholder={t.common.optional}
                />
              </label>
              {error && (
                <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                  {error}
                </div>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="btn btn-outline">
                  {t.common.cancel}
                </button>
                <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">
                  {pending ? t.owner.fleet.submitting : t.owner.fleet.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function Input({
  name,
  label,
  ...rest
}: {
  name: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">{label}</span>
      <input name={name} className="input mt-1.5" {...rest} />
    </label>
  );
}

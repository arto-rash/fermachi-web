"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { addTractorAction, editTractorAction, uploadImageAction } from "./actions";
import { tListingType } from "@/lib/i18n";
import type { Category, Listing, PriceUnit } from "@/lib/api-types";

const PRICE_UNITS: PriceUnit[] = [
  "per_hour",
  "per_day",
  "per_hectare",
  "per_trip",
  "per_item",
  "per_kg",
];

// Common goods units offered as a dropdown; "other" reveals a free-text field.
const UNIT_OPTIONS = ["kq", "ton", "litr", "ədəd", "kisə"];

export function AddListingDialog({
  categories,
  editing,
  trigger = "button",
}: {
  categories: Category[];
  /** When provided, the dialog edits this listing instead of creating a new one. */
  editing?: Listing;
  /** How the opener renders: a primary button (default) or a small outline button. */
  trigger?: "button" | "outline";
}) {
  const t = useT();
  const isEdit = !!editing;
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  const initialCategoryId =
    editing?.category_id ?? categories[0]?.id ?? 0;
  const [categoryId, setCategoryId] = useState<number>(initialCategoryId);
  // Unit dropdown: a preset value, "other" (custom text), or "" (none).
  const [unitMode, setUnitMode] = useState<string>(
    editing?.unit ? (UNIT_OPTIONS.includes(editing.unit) ? editing.unit : "other") : "",
  );
  const category = useMemo(
    () => categories.find((c) => c.id === categoryId) ?? null,
    [categories, categoryId],
  );
  const type = category?.type ?? editing?.type ?? "rental";
  const isGoods = type === "goods";

  const [photoUrl, setPhotoUrl] = useState<string>(editing?.photo_url ?? "");
  const editHp =
    typeof editing?.attributes?.horsepower === "number"
      ? (editing.attributes.horsepower as number)
      : undefined;

  function onSubmit(formData: FormData) {
    start(async () => {
      const r = isEdit
        ? await editTractorAction(editing!.id, formData)
        : await addTractorAction(formData);
      if (!r.ok) setError(r.message);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className={trigger === "outline" ? "btn btn-outline" : "btn btn-primary"}
      >
        {isEdit ? t.owner.fleet.edit : t.owner.fleet.add}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">
                {isEdit ? t.owner.fleet.editTitle : t.owner.fleet.dialogTitle}
              </h3>
              <button onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>
            <form action={onSubmit} className="p-5 space-y-3">
              {/* Hidden type, derived from the selected category. */}
              <input type="hidden" name="type" value={type} />
              {/* photo_url is set by the image field below (upload or pasted URL). */}
              <input type="hidden" name="photo_url" value={photoUrl} />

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
                defaultValue={editing?.title}
              />

              <ImageField
                t={t}
                value={photoUrl}
                onChange={setPhotoUrl}
                onUpload={uploadImageAction}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  name="price"
                  label={t.owner.fleet.priceLabel}
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={editing?.price ?? undefined}
                />
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.owner.fleet.priceUnitLabel}
                  </label>
                  <select
                    name="price_unit"
                    defaultValue={
                      (isEdit && categoryId === editing?.category_id
                        ? editing?.price_unit
                        : null) ??
                      category?.default_price_unit ??
                      "per_hour"
                    }
                    key={`${category?.id ?? "none"}-${
                      isEdit && categoryId === editing?.category_id
                        ? editing?.price_unit
                        : ""
                    }`}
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
                <select
                  name="status"
                  defaultValue={editing?.status ?? "available"}
                  className="input mt-1.5"
                >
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
                    defaultValue={editing?.quantity_available ?? undefined}
                  />
                  <div>
                    <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                      {t.owner.fleet.unitLabel}
                    </label>
                    <select
                      value={unitMode}
                      onChange={(e) => setUnitMode(e.target.value)}
                      name={unitMode === "other" ? undefined : "unit"}
                      className="input mt-1.5"
                    >
                      <option value="">–</option>
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                      <option value="other">{t.owner.fleet.unitOther}</option>
                    </select>
                    {unitMode === "other" && (
                      <input
                        name="unit"
                        maxLength={32}
                        autoFocus
                        placeholder={t.owner.fleet.unitOtherPlaceholder}
                        defaultValue={editing?.unit && !UNIT_OPTIONS.includes(editing.unit) ? editing.unit : ""}
                        className="input mt-2"
                      />
                    )}
                  </div>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <Input
                      name="current_lat"
                      label={t.owner.fleet.latLabel}
                      type="number"
                      step="0.000001"
                      defaultValue={editing?.location.lat ?? undefined}
                    />
                    <Input
                      name="current_lng"
                      label={t.owner.fleet.lngLabel}
                      type="number"
                      step="0.000001"
                      defaultValue={editing?.location.lng ?? undefined}
                    />
                    <Input
                      name="service_radius_km"
                      label={t.owner.fleet.radiusLabel}
                      type="number"
                      min={1}
                      max={500}
                      defaultValue={editing?.location.service_radius_km ?? undefined}
                    />
                  </div>
                  {type === "rental" && (
                    <Input
                      name="horsepower"
                      label={t.owner.fleet.hpLabel}
                      type="number"
                      min={10}
                      max={800}
                      defaultValue={editHp}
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
                  defaultValue={editing?.description ?? undefined}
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
                  {pending
                    ? isEdit
                      ? t.owner.fleet.saving
                      : t.owner.fleet.submitting
                    : isEdit
                    ? t.owner.fleet.save
                    : t.owner.fleet.add}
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

/**
 * Image picker: uploads the chosen file through the upload server action (which
 * forwards it to the API), shows a preview, and also accepts a pasted URL as a
 * fallback. The resolved URL is lifted up via `onChange` and submitted in the
 * hidden `photo_url` field. File APIs are only touched in this client component.
 */
function ImageField({
  t,
  value,
  onChange,
  onUpload,
}: {
  t: ReturnType<typeof useT>;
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
      fd.append("file", file);
      const r = await onUpload(fd);
      if (r.ok) onChange(r.url);
      else setErr(r.message);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {t.owner.fleet.photoLabel}
      </span>
      <div className="mt-1.5 flex items-start gap-3">
        <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 border border-[var(--border)] bg-[#eef1ea] flex items-center justify-center">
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

"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { tService } from "@/lib/i18n";
import { addEquipmentAction, adminUpdateEquipmentAction, deleteEquipmentAction, updateEquipmentAction } from "./actions";
import { DocumentTile } from "@/app/tractor/DocumentPicker";
import type { Category, Equipment, TractorService } from "@/lib/api-types";
import { Checkbox } from "@/components/Checkbox";
import { SearchSelect } from "@/components/SearchSelect";
import { Icon } from "@/components/ui";

const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), { ssr: false });

const num = (v: number | null | undefined) => (v == null ? "" : String(v));

/**
 * Which service functions each equipment TYPE can perform (by category slug).
 * A tractor pulls implements but can't give agronomy advice; a drone only
 * sprays. Types absent here (and "Other") accept any service. Kept in sync with
 * the backend `EquipmentController::TYPE_FUNCTIONS`.
 */
const EQUIPMENT_FUNCTION_SLUGS: Record<string, string[]> = {
  // The tractor works themselves (with prices) come from the tractor catalog.
  tractor: ["plowing", "harrowing", "planting", "spraying", "baling", "transport", "soil-cultivation"],
  harvester: ["harvesting"],
  drone: ["spraying"],
  "sprayer-rig": ["spraying"],
  irrigation: [],
};

/** Allowed function slugs for a type, or null when any service is allowed. */
function allowedFunctionsFor(typeSlug: string | null): string[] | null {
  if (!typeSlug || typeSlug === "other") return null;
  return EQUIPMENT_FUNCTION_SLUGS[typeSlug] ?? null;
}

export function EquipmentDialog({
  types,
  functions,
  equipment,
  works = [],
  compact = false,
  admin = false,
}: {
  /** Rental categories – the equipment type options. */
  types: Category[];
  /** Service categories – the function options. */
  functions: Category[];
  equipment?: Equipment;
  /** The tractor works with reference prices (tractor type only). */
  works?: TractorService[];
  compact?: boolean;
  /** An admin correcting a member's machine: saved via the admin route, no texpasport, no delete. */
  admin?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const isEdit = !!equipment;

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // Tractor first: it's what owners add. A new machine starts as a tractor.
  const tractorType = types.find((c) => c.slug === "tractor");
  const [typeValue, setTypeValue] = useState<string>(
    equipment ? (equipment.category_id ? String(equipment.category_id) : "other") : tractorType ? String(tractorType.id) : "",
  );
  const [typeOther, setTypeOther] = useState(equipment?.type_other ?? "");
  const [fnIds, setFnIds] = useState<number[]>(equipment?.function_ids ?? []);
  // Tractor works: category id → price/ha and ha/day, as typed.
  const [rates, setRates] = useState<Record<number, { price: string; pace: string }>>(() =>
    Object.fromEntries(
      (equipment?.services ?? [])
        .filter((s) => works.some((w) => w.category_id === s.category_id))
        .map((s) => [s.category_id, { price: num(s.price_per_ha), pace: num(s.ha_per_day) }]),
    ),
  );
  // Tractors: the texpasport's front and back photos, private paths (both required on create).
  const [texpasport, setTexpasport] = useState<string | null>(null);
  const [texpasportBack, setTexpasportBack] = useState<string | null>(null);
  const [base, setBase] = useState<{ lat: number; lng: number } | null>(
    equipment?.base_lat != null && equipment?.base_lng != null ? { lat: equipment.base_lat, lng: equipment.base_lng } : null,
  );

  function toggleWork(w: TractorService) {
    setRates((r) => {
      const next = { ...r };
      if (next[w.category_id]) delete next[w.category_id];
      else next[w.category_id] = { price: num(w.reference_price_per_ha), pace: "" };
      return next;
    });
  }

  function toggleFn(id: number) {
    setFnIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  // Functions the currently-selected type can perform.
  const selectedTypeSlug =
    typeValue === "other" ? "other" : (types.find((c) => String(c.id) === typeValue)?.slug ?? null);
  const allowed = allowedFunctionsFor(selectedTypeSlug);
  const isTractor = selectedTypeSlug === "tractor";
  // Sent as JSON; the action turns it into the API's services list.
  const servicesJson = JSON.stringify([
    ...Object.entries(rates).map(([id, r]) => ({
      category_id: Number(id),
      price_per_ha: r.price ? Number(r.price.replace(",", ".")) : null,
      ha_per_day: r.pace ? Number(r.pace.replace(",", ".")) : null,
    })),
    ...fnIds.filter((id) => !rates[id]).map((id) => ({ category_id: id })),
  ]);
  const visibleFunctions = functions.filter((c) => !allowed || allowed.includes(c.slug));

  function pickType(v: string) {
    setTypeValue(v);
    // Drop any selected functions the new type can't perform.
    const slug = v === "other" ? "other" : (types.find((c) => String(c.id) === v)?.slug ?? null);
    const allow = allowedFunctionsFor(slug);
    if (allow) {
      setFnIds((prev) =>
        prev.filter((id) => {
          const s = functions.find((c) => c.id === id)?.slug;
          return s != null && allow.includes(s);
        }),
      );
    }
  }

  function onSubmit(formData: FormData) {
    setError(null);
    start(async () => {
      const r = admin && isEdit
        ? await adminUpdateEquipmentAction(equipment!.id, formData)
        : isEdit
          ? await updateEquipmentAction(equipment!.id, formData)
          : await addEquipmentAction(formData);
      if (!r.ok) setError(r.message);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  function onDelete() {
    if (!equipment) return;
    if (!window.confirm(t.farmer.equipment.deleteConfirm)) return;
    start(async () => {
      const r = await deleteEquipmentAction(equipment.id);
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
        className={compact ? "btn btn-outline btn-sm" : "btn btn-primary"}
      >
        {!isEdit && !compact && <Icon name="plus" size={18} />}
        {isEdit ? t.common.edit : t.farmer.equipment.add}
      </button>
      {/* Portal: the opener can sit inside the green PageHeader band; render the
          modal at document.body so it never inherits hero-panel styling. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">
                {admin ? t.adminEdit.tractorTitle : isEdit ? t.farmer.equipment.editTitle : t.farmer.equipment.dialogTitle}
              </h3>
              <button onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>

            <form
              action={onSubmit}
              // Mirrors the server: a new tractor needs its texpasport, both
              // sides. Checked before the action runs, so the form keeps what was typed.
              onSubmit={(ev) => {
                if (isTractor && !admin && !isEdit && (!texpasport || !texpasportBack)) {
                  ev.preventDefault();
                  setError(!texpasport ? t.tractorCheck.texpasportRequired : t.tractorCheck.texpasportBackRequired);
                }
              }}
              className="p-5 space-y-3"
            >
              <input type="hidden" name="function_ids" value={fnIds.join(",")} />
              {isTractor && <input type="hidden" name="services" value={servicesJson} />}
              {isTractor && base && <input type="hidden" name="base_lat" value={base.lat} />}
              {isTractor && base && <input type="hidden" name="base_lng" value={base.lng} />}
              {isTractor && texpasport && <input type="hidden" name="texpasport" value={texpasport} />}
              {isTractor && texpasportBack && <input type="hidden" name="texpasport_back" value={texpasportBack} />}

              {/* Type */}
              <div>
                <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                  {t.farmer.equipment.typeLabel}
                </span>
                <SearchSelect
                  name="category_id"
                  value={typeValue}
                  onChange={pickType}
                  placeholder={t.common.choose}
                  ariaLabel={t.farmer.equipment.typeLabel}
                  className="mt-1.5"
                  options={[
                    ...[...types]
                      .sort((a, b) => Number(b.slug === "tractor") - Number(a.slug === "tractor"))
                      .map((c) => ({ value: String(c.id), label: c.name })),
                    { value: "other", label: t.farmer.equipment.typeOther },
                  ]}
                />
              </div>

              {typeValue === "other" && (
                <Input
                  name="type_other"
                  label={t.farmer.equipment.otherTypeLabel}
                  placeholder={t.farmer.equipment.otherTypePlaceholder}
                  value={typeOther}
                  onChange={(e) => setTypeOther(e.target.value)}
                />
              )}

              <Input
                name="name"
                label={t.farmer.equipment.nameLabel}
                placeholder={t.farmer.equipment.namePlaceholder}
                required
                defaultValue={equipment?.name}
              />
              <Input
                name="serial_number"
                label={t.farmer.equipment.serialLabel}
                placeholder={t.farmer.equipment.serialPlaceholder}
                defaultValue={equipment?.serial_number ?? ""}
              />

              {isTractor && (
                <div className="space-y-3 rounded-xl border border-[var(--border)] p-3">
                  <div className="text-sm font-semibold">{t.tractorForm.details}</div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input name="make" label={t.tractorForm.make} placeholder="Belarus" defaultValue={equipment?.make ?? ""} />
                    <Input name="model" label={t.tractorForm.model} placeholder="82.1" defaultValue={equipment?.model ?? ""} />
                    <Input name="year" label={t.tractorForm.year} inputMode="numeric" placeholder="2019" defaultValue={num(equipment?.year)} />
                    <Input name="horsepower" label={t.tractorForm.horsepower} inputMode="numeric" placeholder="81" defaultValue={num(equipment?.horsepower)} />
                    <Input name="plate_number" label={t.tractorForm.plate} placeholder="10-AB-123" defaultValue={equipment?.plate_number ?? ""} />
                    <Input name="service_radius_km" label={t.tractorForm.radius} inputMode="numeric" defaultValue={String(equipment?.service_radius_km ?? 50)} />
                  </div>
                  {/* The admin checks every tractor against its texpasport. */}
                  {!admin && (
                    <div>
                      <div className="text-sm font-medium">{`${t.tractorCheck.texpasport}${isEdit ? "" : " *"}`}</div>
                      <p className="mb-2 text-sm text-[var(--muted)]">{t.tractorCheck.bothSides}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <DocumentTile
                          title={t.tractorCheck.front}
                          hasFile={equipment?.has_texpasport}
                          onFile={(path) => {
                            setTexpasport(path);
                            setError(null);
                          }}
                          onError={setError}
                        />
                        <DocumentTile
                          title={t.tractorCheck.back}
                          hasFile={equipment?.has_texpasport_back}
                          onFile={(path) => {
                            setTexpasportBack(path);
                            setError(null);
                          }}
                          onError={setError}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isTractor && works.length > 0 && (
                <div>
                  <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.tractorForm.works}</span>
                  <p className="text-xs text-[var(--muted)]">{t.tractorForm.worksHint}</p>
                  <ul className="mt-2 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
                    {works.map((w) => {
                      const r = rates[w.category_id];
                      return (
                        <li key={w.id} className="px-3 py-1">
                          <Checkbox
                            checked={!!r}
                            onChange={() => toggleWork(w)}
                            label={
                              <span className="flex items-center gap-3">
                                <span className="flex-1">{tService(t, w.slug, w.name)}</span>
                                <span className="text-xs font-medium text-[var(--muted)]">{t.tractorForm.reference(num(w.reference_price_per_ha))}</span>
                              </span>
                            }
                          />
                          {r && (
                            <div className="mb-2 grid grid-cols-2 gap-2 pl-[34px]">
                              <label className="block text-xs text-[var(--muted)]">
                                {t.tractorForm.pricePerHa}
                                <input
                                  className="input mt-1"
                                  inputMode="decimal"
                                  value={r.price}
                                  onChange={(e) => setRates((x) => ({ ...x, [w.category_id]: { ...r, price: e.target.value } }))}
                                />
                              </label>
                              <label className="block text-xs text-[var(--muted)]">
                                {t.tractorForm.haPerDay}
                                <input
                                  className="input mt-1"
                                  inputMode="decimal"
                                  value={r.pace}
                                  onChange={(e) => setRates((x) => ({ ...x, [w.category_id]: { ...r, pace: e.target.value } }))}
                                />
                              </label>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {isTractor && (
                <div>
                  <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.tractorForm.base}</span>
                  <p className="mb-2 text-xs text-[var(--muted)]">{t.tractorForm.baseHint}</p>
                  <FarmMap
                    mode="point"
                    height={240}
                    initialPoint={base}
                    center={base ?? { lat: 40.4, lng: 47.7 }}
                    zoom={base ? 10 : 6}
                    onPoint={setBase}
                    locate
                  />
                </div>
              )}

              {/* Functions – only those the selected type can perform. */}
              {typeValue !== "" && visibleFunctions.length > 0 && (
                <div>
                  <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                    {t.farmer.equipment.functionsLabel}
                  </span>
                  <p className="text-xs text-[var(--muted)] mt-0.5">{t.farmer.equipment.functionsHint}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {visibleFunctions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleFn(c.id)}
                        className={fnIds.includes(c.id) ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm"}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                  {t.farmer.equipment.notesLabel}
                </span>
                <textarea
                  name="notes"
                  className="input mt-1.5 min-h-[60px]"
                  placeholder={t.common.optional}
                  defaultValue={equipment?.notes ?? ""}
                />
              </label>

              {/* GPS – coming soon */}
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">{t.farmer.equipment.trackingLabel}</div>
                  <div className="text-xs text-[var(--muted)]">{t.farmer.equipment.trackingNote}</div>
                </div>
                <span className="badge badge-amber shrink-0">{t.farmer.equipment.trackingComingSoon}</span>
              </div>

              {error && (
                <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-xs text-[var(--red)]">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                {isEdit && !admin && (
                  <button type="button" onClick={onDelete} className="btn btn-danger mr-auto" disabled={pending}>
                    {t.common.delete}
                  </button>
                )}
                <button type="button" onClick={() => setOpen(false)} className="btn btn-outline">
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  disabled={pending || typeValue === ""}
                  title={typeValue === "" ? t.common.choose : undefined}
                  className="btn btn-primary disabled:opacity-50"
                >
                  {pending ? t.farmer.equipment.saving : t.farmer.equipment.save}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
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
      <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      <input name={name} className="input mt-1.5" {...rest} />
    </label>
  );
}

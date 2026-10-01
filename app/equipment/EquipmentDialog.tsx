"use client";

import { useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { addEquipmentAction, deleteEquipmentAction, updateEquipmentAction } from "./actions";
import type { Category, Equipment } from "@/lib/api-types";

/**
 * Which service functions each equipment TYPE can perform (by category slug).
 * A tractor pulls implements but can't give agronomy advice; a drone only
 * sprays. Types absent here (and "Other") accept any service. Kept in sync with
 * the backend `EquipmentController::TYPE_FUNCTIONS`.
 */
const EQUIPMENT_FUNCTION_SLUGS: Record<string, string[]> = {
  tractor: ["plowing", "harrowing", "planting", "spraying", "baling", "transport"],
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
  compact = false,
}: {
  /** Rental categories – the equipment type options. */
  types: Category[];
  /** Service categories – the function options. */
  functions: Category[];
  equipment?: Equipment;
  compact?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const isEdit = !!equipment;

  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [typeValue, setTypeValue] = useState<string>(
    equipment ? (equipment.category_id ? String(equipment.category_id) : "other") : "",
  );
  const [typeOther, setTypeOther] = useState(equipment?.type_other ?? "");
  const [fnIds, setFnIds] = useState<number[]>(equipment?.function_ids ?? []);

  function toggleFn(id: number) {
    setFnIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  // Functions the currently-selected type can perform.
  const selectedTypeSlug =
    typeValue === "other" ? "other" : (types.find((c) => String(c.id) === typeValue)?.slug ?? null);
  const allowed = allowedFunctionsFor(selectedTypeSlug);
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
      const r = isEdit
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
        {isEdit ? t.common.edit : t.farmer.equipment.add}
      </button>
      {/* Portal: the opener can sit inside the green PageHeader band; render the
          modal at document.body so it never inherits hero-panel styling. */}
      {open && createPortal(
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">
                {isEdit ? t.farmer.equipment.editTitle : t.farmer.equipment.dialogTitle}
              </h3>
              <button onClick={() => setOpen(false)} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>

            <form action={onSubmit} className="p-5 space-y-3">
              <input type="hidden" name="function_ids" value={fnIds.join(",")} />

              {/* Type */}
              <label className="block">
                <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                  {t.farmer.equipment.typeLabel}
                </span>
                <select
                  name="category_id"
                  value={typeValue}
                  onChange={(e) => pickType(e.target.value)}
                  className="input mt-1.5"
                >
                  {typeValue === "" && <option value="">{t.common.choose}</option>}
                  {types.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.name}
                    </option>
                  ))}
                  <option value="other">{t.farmer.equipment.typeOther}</option>
                </select>
              </label>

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
              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface,#f7f9f4)] p-3 flex items-center justify-between gap-3">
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
                {isEdit && (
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

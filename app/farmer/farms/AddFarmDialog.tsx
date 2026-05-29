"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { addFarmAction } from "./actions";

export function AddFarmDialog() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function close() {
    setOpen(false);
    setError(null);
  }

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const r = await addFarmAction(formData);
      if (!r.ok) setError(r.message);
      else {
        close();
        router.refresh();
      }
    });
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn btn-primary">
        {t.farmer.farms.add}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="card w-full max-w-md max-h-[90vh] overflow-auto">
            <div className="p-5 border-b flex items-center justify-between">
              <h3 className="font-semibold">{t.farmer.farms.dialogTitle}</h3>
              <button onClick={close} className="btn btn-ghost btn-sm">
                ✕
              </button>
            </div>
            <form action={onSubmit} className="p-5 space-y-3">
              <Label name="name" label={t.farmer.farms.nameLabel} placeholder={t.farmer.farms.namePh} required />
              <div className="grid grid-cols-2 gap-3">
                <Label
                  name="latitude"
                  label={t.farmer.farms.latLabel}
                  type="number"
                  step="0.000001"
                  required
                  placeholder="40.4093"
                />
                <Label
                  name="longitude"
                  label={t.farmer.farms.lngLabel}
                  type="number"
                  step="0.000001"
                  required
                  placeholder="49.8671"
                />
              </div>
              <Label
                name="size_hectares"
                label={t.farmer.farms.sizeLabel}
                type="number"
                step="0.1"
                min={0.1}
                required
                placeholder="4.5"
              />
              <div className="grid grid-cols-2 gap-3">
                <Label name="region" label={t.farmer.farms.regionLabel} placeholder={t.farmer.farms.regionPh} />
                <Label
                  name="country"
                  label={t.farmer.farms.countryLabel}
                  maxLength={2}
                  placeholder={t.farmer.farms.countryPh}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Label name="primary_crop" label={t.farmer.farms.primaryCrop} placeholder={t.farmer.farms.cropPh} />
                <Label name="soil_type" label={t.farmer.farms.soilLabel} placeholder={t.farmer.farms.soilPh} />
              </div>
              <Label name="address" label={t.farmer.farms.addressLabel} placeholder={t.farmer.farms.addressPh} />
              <label className="block">
                <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.common.notes}
                </span>
                <textarea
                  name="notes"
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
                <button type="button" onClick={close} className="btn btn-outline">
                  {t.common.cancel}
                </button>
                <button type="submit" disabled={pending} className="btn btn-primary disabled:opacity-50">
                  {pending ? t.farmer.farms.submitting : t.farmer.farms.add}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function Label({
  name,
  label,
  ...rest
}: {
  name: string;
  label: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {label}
      </span>
      <input name={name} className="input mt-1.5" {...rest} />
    </label>
  );
}

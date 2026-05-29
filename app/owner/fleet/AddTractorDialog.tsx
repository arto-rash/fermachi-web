"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { addTractorAction } from "./actions";
import { tService } from "@/lib/i18n";
import type { Implement, Service } from "@/lib/api-types";

export function AddTractorDialog({
  services,
  implementsList,
}: {
  services: Service[];
  implementsList: Implement[];
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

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
              <div className="grid grid-cols-2 gap-3">
                <Input name="make" label={t.owner.fleet.makeLabel} required placeholder="John Deere" />
                <Input name="model" label={t.owner.fleet.modelLabel} required placeholder="5050D" />
              </div>
              <Input name="name" label={t.owner.fleet.nameLabel} placeholder={t.owner.fleet.namePh} />
              <div className="grid grid-cols-3 gap-3">
                <Input name="year" label={t.owner.fleet.yearLabel} type="number" min={1950} max={2100} />
                <Input name="horsepower" label={t.owner.fleet.hpLabel} type="number" min={10} max={800} />
                <Input name="registration_number" label={t.owner.fleet.regLabel} maxLength={32} />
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
              <div className="grid grid-cols-3 gap-3">
                <Input name="hourly_rate" label={t.owner.fleet.hourlyRate} type="number" step="0.01" min={0} />
                <Input name="daily_rate" label={t.owner.fleet.dailyRate} type="number" step="0.01" min={0} />
                <Input name="per_hectare_rate" label={t.owner.fleet.perHaRate} type="number" step="0.01" min={0} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input name="current_lat" label={t.owner.fleet.latLabel} type="number" step="0.000001" />
                <Input name="current_lng" label={t.owner.fleet.lngLabel} type="number" step="0.000001" />
                <Input
                  name="service_radius_km"
                  label={t.owner.fleet.radiusLabel}
                  type="number"
                  min={1}
                  max={500}
                />
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.owner.fleet.servicesOffered}
                </label>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {services.map((s) => (
                    <label key={s.id} className="flex items-center gap-2 p-2 border rounded-md text-sm">
                      <input
                        type="checkbox"
                        name="services"
                        value={s.id}
                        className="accent-[var(--primary)]"
                      />
                      {tService(t, s.slug, s.name)}
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.owner.fleet.implements}
                </label>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {implementsList.map((i) => (
                    <label key={i.id} className="flex items-center gap-2 p-2 border rounded-md text-sm">
                      <input
                        type="checkbox"
                        name="implements"
                        value={i.id}
                        className="accent-[var(--primary)]"
                      />
                      {i.name}
                    </label>
                  ))}
                </div>
              </div>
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

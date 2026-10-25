"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Sheet } from "@/components/Sheet";
import { Checkbox } from "@/components/Checkbox";
import { CityPicker, type CityValue } from "@/components/CityPicker";
import { Icon, SegmentedPills } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Category, TractorAccount, User } from "@/lib/api-types";
import type { City } from "@/lib/cities";
import { updateUserAction } from "../actions";

const str = (v: number | null | undefined) => (v == null ? "" : String(v));
const numOrNull = (s: string) => {
  const v = Number(s.replace(",", "."));
  return s.trim() !== "" && Number.isFinite(v) ? v : null;
};

/**
 * "Redaktə et" on the admin user page: the account (name, phone, email,
 * rayon, account types) and, when that type is on, the owner and operator
 * details. Saved with PATCH /admin/users/{id}; every change is logged.
 */
export function UserEditSheet({
  user: u,
  tractor,
  cities,
  machineTypes,
}: {
  user: User;
  tractor: TractorAccount | null;
  cities: City[];
  machineTypes: Category[];
}) {
  const t = useT();
  const e = t.adminEdit;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const owner = tractor?.owner;
  const op = tractor?.operator?.profile;
  const [name, setName] = useState(u.name);
  const [phone, setPhone] = useState(u.phone ?? "");
  const [email, setEmail] = useState(u.email ?? "");
  const [city, setCity] = useState<CityValue | null>(() => {
    const c = cities.find((x) => x.slug === u.region);
    return c ? { slug: c.slug, lat: c.lat, lng: c.lng, exact: false } : null;
  });
  const [isFarmer, setFarmer] = useState(!!u.is_farmer);
  const [isOwner, setOwner] = useState(!!u.is_tractor_owner);
  const [isOperator, setOperator] = useState(!!u.is_operator);
  const [kind, setKind] = useState<"person" | "company">(owner?.kind ?? u.owner_profile?.kind ?? "person");
  const [business, setBusiness] = useState(owner?.business_name ?? "");
  const [voen, setVoen] = useState(owner?.voen ?? "");
  const [fin, setFin] = useState(owner?.fin ?? "");
  const [drives, setDrives] = useState(!!owner?.drives_self);
  const [licence, setLicence] = useState(op?.licence_number ?? "");
  const [experience, setExperience] = useState(str(op?.experience_years));
  const [radius, setRadius] = useState(str(op?.radius_km ?? 50));
  const [minRate, setMinRate] = useState(str(op?.min_rate_per_ha));
  const [machines, setMachines] = useState<number[]>(op?.machine_type_ids ?? (op?.machine_types ?? []).map((c) => c.id));

  function save() {
    setError(null);
    start(async () => {
      const r = await updateUserAction(u.id, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || null,
        region: city?.slug ?? null,
        is_farmer: isFarmer,
        is_tractor_owner: isOwner,
        is_operator: isOperator,
        ...(isOwner
          ? {
              owner: {
                kind,
                business_name: kind === "company" ? business.trim() || null : null,
                voen: kind === "company" ? voen.trim() || null : null,
                fin: kind === "person" ? fin.trim() || null : null,
                drives_self: drives,
              },
            }
          : {}),
        ...(isOperator
          ? {
              operator: {
                licence_number: licence.trim() || null,
                experience_years: numOrNull(experience),
                radius_km: numOrNull(radius),
                min_rate_per_ha: numOrNull(minRate),
                machine_type_ids: machines,
              },
            }
          : {}),
      });
      if (!r.ok) return setError(r.message);
      setOpen(false);
      router.refresh();
    });
  }

  const input = (label: string, value: string, set: (v: string) => void, opts: { numeric?: boolean; type?: string; hint?: string } = {}) => (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      <input
        className="input"
        type={opts.type ?? "text"}
        inputMode={opts.numeric ? "decimal" : undefined}
        value={value}
        onChange={(ev) => set(ev.target.value)}
      />
      {opts.hint && <span className="mt-1 block text-xs text-[var(--muted)]">{opts.hint}</span>}
    </label>
  );

  return (
    <>
      <button type="button" className="btn btn-outline btn-sm" onClick={() => setOpen(true)}>
        <Icon name="create" size={16} />
        {e.edit}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={e.userTitle}>
        <div className="space-y-3">
          {input(e.name, name, setName)}
          {input(e.phone, phone, setPhone, { type: "tel" })}
          {input(e.email, email, setEmail, { type: "email" })}
          <div>
            <span className="mb-1 block text-sm font-semibold">{e.region}</span>
            <CityPicker cities={cities} value={city} onChange={setCity} locate={false} exactNote={false} />
          </div>

          <div>
            <span className="mb-1 block text-sm font-semibold">{e.types}</span>
            <Checkbox checked={isFarmer} onChange={setFarmer} label={e.farmer} />
            <Checkbox checked={isOwner} onChange={setOwner} label={e.owner} />
            <Checkbox checked={isOperator} onChange={setOperator} label={e.operator} />
          </div>

          {isOwner && (
            <div className="space-y-3 rounded-xl border border-[var(--border)] p-3">
              <div className="font-semibold">{e.owner}</div>
              <SegmentedPills
                value={kind}
                onChange={setKind}
                options={[
                  { value: "person", label: t.ownerSetup.kindPerson },
                  { value: "company", label: t.ownerSetup.kindCompany },
                ]}
              />
              {kind === "company" ? (
                <>
                  {input(e.businessName, business, setBusiness)}
                  {input(e.voen, voen, setVoen, { numeric: true })}
                </>
              ) : (
                input(e.fin, fin, (v) => setFin(v.toUpperCase().replace(/[^A-Z0-9]/g, "")))
              )}
              <Checkbox checked={drives} onChange={setDrives} label={e.drivesSelf} />
            </div>
          )}

          {isOperator && (
            <div className="space-y-3 rounded-xl border border-[var(--border)] p-3">
              <div className="font-semibold">{e.operator}</div>
              {input(e.licenceNumber, licence, setLicence)}
              <div className="grid grid-cols-2 gap-3">
                {input(e.experience, experience, setExperience, { numeric: true })}
                {input(e.radius, radius, setRadius, { numeric: true })}
              </div>
              {input(e.minRate, minRate, setMinRate, { numeric: true })}
              {machineTypes.length > 0 && (
                <div>
                  <span className="mb-1 block text-sm font-semibold">{e.machines}</span>
                  {machineTypes.map((c) => (
                    <Checkbox
                      key={c.id}
                      checked={machines.includes(c.id)}
                      onChange={(on) => setMachines((m) => (on ? [...m, c.id] : m.filter((x) => x !== c.id)))}
                      label={tService(t, c.slug, c.name)}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          <button
            type="button"
            disabled={pending || !name.trim() || !phone.trim()}
            onClick={save}
            className="btn btn-primary w-full justify-center disabled:opacity-50"
          >
            {e.save}
          </button>
        </div>
      </Sheet>
    </>
  );
}

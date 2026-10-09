"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Card, pillClass } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Category, OperatorProfile, User } from "@/lib/api-types";
import { saveOperatorAction } from "../actions";
import { DocumentPicker } from "../DocumentPicker";

export function OperatorForm({ user, profile, types }: { user: User; profile: OperatorProfile | null; types: Category[] }) {
  const t = useT();
  const o = t.operatorSetup;
  const router = useRouter();
  const [machines, setMachines] = useState<number[]>(profile?.machine_type_ids ?? []);
  // A new licence goes to private storage; one already on file counts.
  const [licenceDoc, setLicenceDoc] = useState<string | null>(null);
  const hasLicence = !!(profile?.has_licence_document || profile?.licence_photo_url);
  const [licence, setLicence] = useState(profile?.licence_number ?? "");
  const [experience, setExperience] = useState(profile?.experience_years?.toString() ?? "");
  const [radius, setRadius] = useState(String(profile?.radius_km ?? 50));
  const [minRate, setMinRate] = useState(profile?.min_rate_per_ha?.toString() ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [available, setAvailable] = useState(profile?.is_available ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function save() {
    if (machines.length === 0) return setError(o.needMachine);
    if (!licenceDoc && !hasLicence) return setError(o.needPhoto);
    setError(null);
    start(async () => {
      const r = await saveOperatorAction({
        machine_type_ids: machines,
        licence_document: licenceDoc,
        licence_number: licence.trim() || null,
        experience_years: experience ? Number(experience) : null,
        radius_km: Number(radius) || 50,
        min_rate_per_ha: minRate ? Number(minRate.replace(",", ".")) : null,
        bio: bio.trim() || null,
        is_available: available,
      });
      if (!r.ok) return setError(r.message);
      setSaved(true);
      router.refresh();
    });
  }

  const field = (label: string, value: string, set: (v: string) => void, numeric = false) => (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input className="input" value={value} onChange={(e) => set(e.target.value)} inputMode={numeric ? "decimal" : undefined} />
    </label>
  );

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">{o.intro}</p>
      {user.operator_status === "rejected" && user.operator_rejection_reason && (
        <div className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{t.accountTypes.reason(user.operator_rejection_reason)}</div>
      )}
      <div>
        <div className="mb-2 font-semibold">{o.machines}</div>
        <div className="flex flex-wrap gap-2">
          {types.map((c) => {
            const on = machines.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                className={pillClass(on)}
                onClick={() => setMachines((m) => (on ? m.filter((x) => x !== c.id) : [...m, c.id]))}
              >
                {tService(t, c.slug, c.name)}
              </button>
            );
          })}
        </div>
      </div>
      <DocumentPicker label={o.licencePhoto} hasFile={hasLicence} onFile={setLicenceDoc} onError={setError} />
      <p className="text-xs text-[var(--muted)]">{t.ownerSetup.privacy}</p>
      <Card className="space-y-3 p-4">
        {field(o.licenceNumber, licence, setLicence)}
        {field(o.experience, experience, setExperience, true)}
        {field(o.radius, radius, setRadius, true)}
        {field(o.minRate, minRate, setMinRate, true)}
        <label className="block">
          <span className="mb-1 block text-sm font-medium">{o.bio}</span>
          <textarea className="input" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
        </label>
        <label className="flex items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[var(--primary)]" checked={available} onChange={(e) => setAvailable(e.target.checked)} />
          <span className="font-medium">{o.available}</span>
        </label>
      </Card>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {saved && !error && <p className="text-sm font-medium text-[var(--primary)]">{o.saved}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" disabled={pending} onClick={save}>
          {o.save}
        </button>
        <Link href="/" className="btn btn-ghost">
          {o.later}
        </Link>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Card, Icon, SegmentedPills } from "@/components/ui";
import type { OwnerKind, User } from "@/lib/api-types";
import { submitOwnerAction } from "../actions";
import { DocumentPicker } from "../DocumentPicker";
import { LicenceNumberField } from "../LicenceNumberField";
import { Checkbox } from "@/components/Checkbox";

/**
 * "Traktorum var": one form, one review. A company gives its name and VÖEN,
 * a person their FIN and ID card; whoever drives their own tractor adds the
 * licence here too, so the operator side comes with it.
 */
export function OwnerForm({ user, hasLicence, licenceNumber: savedNumber = "", drivesDefault }: { user: User; hasLicence: boolean; licenceNumber?: string; drivesDefault?: boolean }) {
  const t = useT();
  const o = t.ownerSetup;
  const router = useRouter();
  const p = user.owner_profile;
  const [kind, setKind] = useState<OwnerKind>(p?.kind ?? "person");
  const [name, setName] = useState(p?.business_name ?? "");
  const [voen, setVoen] = useState(p?.voen ?? "");
  // The FIN comes back masked; an edit leaves it empty to keep it.
  const [fin, setFin] = useState("");
  const [idDoc, setIdDoc] = useState<string | null>(null);
  // A person usually drives their own tractor, a company has drivers. A saved
  // answer (or the one given at sign-up) wins, as does a tick by hand.
  const [drives, setDrives] = useState(p?.drives_self ?? drivesDefault ?? (p?.kind ?? "person") !== "company");
  const [drivesChosen, setDrivesChosen] = useState(p?.drives_self != null || drivesDefault != null);
  const [licence, setLicence] = useState<string | null>(null);
  const [licenceNumber, setLicenceNumber] = useState(savedNumber);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();
  const status = user.owner_status ?? "none";
  const hasId = !!p?.has_id_document;
  const keepFin = kind === "person" && p?.kind === "person" && !!p.fin;

  function submit() {
    if (kind === "person" && !idDoc && !hasId) return setError(o.needId);
    if (drives && !licence && !hasLicence) return setError(o.needLicence);
    if (drives && !licenceNumber.trim()) return setError(t.operatorSetup.needLicenceNumber);
    setError(null);
    start(async () => {
      const r = await submitOwnerAction({
        kind,
        business_name: kind === "company" ? name.trim() : null,
        voen: kind === "company" ? voen.trim() : null,
        fin: kind === "person" ? fin.trim() || null : null,
        id_document: idDoc,
        drives_self: drives,
        licence_document: drives ? licence : null,
        licence_number: drives ? licenceNumber.trim() : null,
      });
      if (!r.ok) return setError(r.message);
      setSent(true);
      router.refresh();
    });
  }

  if (sent) {
    return (
      <Card className="space-y-3 p-5 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
          <Icon name="checkCircle" size={30} />
        </span>
        <div className="text-lg font-bold">{o.sentTitle}</div>
        <p className="text-sm text-[var(--muted)]">{o.sentBody}</p>
        <div className="flex flex-col gap-2 pt-1">
          <Link href="/equipment" className="btn btn-primary justify-center">
            {o.addTractor}
          </Link>
          <Link href="/" className="btn btn-ghost justify-center">
            {o.later}
          </Link>
        </div>
      </Card>
    );
  }

  const ready =
    kind === "company" ? !!name.trim() && !!voen.trim() : !!fin.trim() || keepFin;

  return (
    <div className="space-y-4">
      <p className="text-sm text-[var(--muted)]">{o.intro}</p>
      {status === "rejected" && user.owner_rejection_reason && (
        <div className="rounded-xl bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{t.accountTypes.reason(user.owner_rejection_reason)}</div>
      )}
      {status === "pending" && <div className="rounded-xl bg-[var(--amber-soft)] p-3 text-sm text-[var(--amber)]">{o.sent}</div>}

      <Card className="space-y-4 p-4">
        <div>
          <div className="mb-2 font-semibold">{o.kindLabel}</div>
          <SegmentedPills
            options={[
              { value: "person", label: o.kindPerson },
              { value: "company", label: o.kindCompany },
            ]}
            value={kind}
            onChange={(k) => {
              setKind(k);
              if (!drivesChosen) setDrives(k !== "company");
            }}
          />
        </div>
        {kind === "company" ? (
          <>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{o.businessName}</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder={o.businessNamePlaceholder} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{o.voen}</span>
              <input className="input" value={voen} onChange={(e) => setVoen(e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={10} placeholder="1234567890" />
            </label>
          </>
        ) : (
          <>
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{o.fin}</span>
              <input
                className="input uppercase"
                value={fin}
                onChange={(e) => setFin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                maxLength={7}
                placeholder={keepFin ? p?.fin ?? "" : "5HK2L7P"}
              />
              <span className="mt-1 block text-xs text-[var(--muted)]">{o.finHint}</span>
            </label>
            <DocumentPicker label={o.idPhoto} hasFile={hasId} onFile={setIdDoc} onError={setError} />
          </>
        )}
      </Card>

      <Card className="space-y-3 p-4">
        <Checkbox
          checked={drives}
          onChange={(v) => {
            setDrives(v);
            setDrivesChosen(true);
          }}
          label={o.drivesSelf}
          hint={o.drivesSelfHint}
        />
        {drives && <DocumentPicker label={o.licencePhoto} hasFile={hasLicence} onFile={setLicence} onError={setError} />}
        {drives && <LicenceNumberField value={licenceNumber} onChange={setLicenceNumber} />}
      </Card>

      <p className="flex items-center gap-2 text-xs text-[var(--muted)]">
        <Icon name="lock" size={14} />
        {o.privacy}
      </p>
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={submit} disabled={pending || !ready} className="btn btn-primary">
          {o.submit}
        </button>
        <Link href="/" className="btn btn-ghost">
          {o.later}
        </Link>
      </div>
    </div>
  );
}

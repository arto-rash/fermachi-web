"use client";

import { isValidPhoneNumber, parsePhoneNumberFromString } from "libphonenumber-js";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Checkbox } from "@/components/Checkbox";
import { useT } from "@/components/LocaleProvider";
import { PhoneField } from "@/components/PhoneField";
import { Sheet } from "@/components/Sheet";
import { Avatar, Badge } from "@/components/ui";
import type { CrewMember } from "@/lib/api-types";
import { addCrewAction, lookupCrewAction, removeCrewAction, updateCrewAction } from "./actions";

type Tractor = { id: number; name: string };

/** "+994 50 100 00 04", or the number as stored when it doesn't parse. */
export function showPhone(p: string | null): string | null {
  return p ? parsePhoneNumberFromString(p)?.formatInternational() ?? p : null;
}
type Lookup = { phone: string; exists: boolean; name: string | null } | null;

/**
 * Add or edit one of the company's operators. Add: the phone (an existing
 * account shows its name, a new one asks for it), then the tractors. Edit:
 * only the tractors, or remove the operator.
 */
export function CrewSheet({
  open,
  onClose,
  tractors,
  member,
  preset,
}: {
  open: boolean;
  onClose: () => void;
  tractors: Tractor[];
  /** Edit this operator; absent to add one. */
  member?: CrewMember | null;
  /** Add for this tractor only ("Təyin et" on a tractor card). */
  preset?: number;
}) {
  if (!open) return null;
  // Remounted per open, so the form starts fresh each time.
  return <CrewForm onClose={onClose} tractors={tractors} member={member ?? null} preset={preset} />;
}

function CrewForm({ onClose, tractors, member, preset }: { onClose: () => void; tractors: Tractor[]; member: CrewMember | null; preset?: number }) {
  const t = useT();
  const c = t.crew;
  const router = useRouter();
  const ids = tractors.map((x) => x.id);
  const coversAll = (sel: number[]) => ids.length > 0 && ids.every((id) => sel.includes(id));
  const [all, setAll] = useState(member ? coversAll(member.equipment_ids) : preset == null);
  const [sel, setSel] = useState<number[]>(member ? member.equipment_ids : preset != null ? [preset] : []);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const fullName = `${name.trim()} ${surname.trim()}`.trim();
  const [lookup, setLookup] = useState<Lookup>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const complete = !member && phone !== "" && isValidPhoneNumber(phone);
  // Ask whether the number has an account once it looks whole (debounced).
  useEffect(() => {
    if (!complete) return;
    let live = true;
    const timer = setTimeout(async () => {
      const r = await lookupCrewAction(phone);
      if (live) setLookup(r ? { phone, ...r } : { phone, exists: false, name: null });
    }, 500);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [phone, complete]);
  const found = complete && lookup?.phone === phone ? lookup : null;

  function toggle(id: number, on: boolean) {
    setSel((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  }

  function save() {
    setError(null);
    setErrors({});
    const assign = all ? { all: true as const } : { equipment_ids: sel };
    start(async () => {
      const r = member
        ? await updateCrewAction(member.id, assign)
        : await addCrewAction({ phone, ...(found && !found.exists && fullName ? { name: fullName } : {}), ...assign });
      if (r.ok) {
        onClose();
        router.refresh();
        return;
      }
      setErrors(r.fields);
      if (!Object.keys(r.fields).some((k) => ["phone", "name", "equipment_ids"].includes(k))) setError(r.message);
    });
  }

  function remove() {
    if (!member || !window.confirm(c.removeConfirm(member.name))) return;
    start(async () => {
      const r = await removeCrewAction(member.id);
      if (r.ok) {
        onClose();
        router.refresh();
      } else setError(r.message);
    });
  }

  const canSave = !pending && tractors.length > 0 && (member != null || (found != null && (found.exists || (name.trim() !== "" && surname.trim() !== ""))));

  return (
    <Sheet open onClose={onClose} title={member ? undefined : c.add}>
      <div className="space-y-4">
        {member ? (
          <div className="flex items-center gap-3">
            <Avatar name={member.name} src={member.avatar_url} size={44} />
            <div className="min-w-0">
              <div className="truncate text-[16px] font-extrabold">{member.name}</div>
              {member.phone && <div className="text-sm text-[var(--muted)]">{showPhone(member.phone)}</div>}
            </div>
          </div>
        ) : (
          <>
            <PhoneField label={c.phone} value={phone} onChangeE164={setPhone} error={errors.phone} />
            {complete && !found && <p className="text-sm text-[var(--muted)]">{c.checking}</p>}
            {found?.exists && (
              <div className="flex items-center gap-3 rounded-[16px] bg-[var(--surface-2)] px-3.5 py-3">
                <Avatar name={found.name ?? ""} size={36} />
                <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{found.name}</span>
                <Badge tone="green">{c.hasAccount}</Badge>
              </div>
            )}
            {found && !found.exists && (
              <div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold">{c.name}</span>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.login.firstNamePh} autoComplete="off" className={`input w-full ${errors.name ? "border-[var(--danger)]" : ""}`} autoFocus />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-semibold">{c.surname}</span>
                    <input value={surname} onChange={(e) => setSurname(e.target.value)} placeholder={t.login.lastNamePh} autoComplete="off" className={`input w-full ${errors.name ? "border-[var(--danger)]" : ""}`} />
                  </label>
                </div>
                {errors.name ? (
                  <span className="mt-1 block text-xs text-[var(--danger)]">{errors.name}</span>
                ) : (
                  <span className="mt-1 block text-[13px] text-[var(--muted)]">{t.login.nameHint} {c.newAccount}</span>
                )}
              </div>
            )}
          </>
        )}

        <div>
          <div className="text-sm font-semibold">{c.tractorsLabel}</div>
          {tractors.length === 0 ? (
            <p className="mt-1 text-sm text-[var(--muted)]">{c.noTractors}</p>
          ) : (
            <>
              <Checkbox checked={all} onChange={setAll} label={c.assignAll} />
              {/* While "all" is on, every tractor is in (and locked). */}
              <div className="ml-3 border-l border-[var(--border)] pl-3">
                {tractors.map((x) => (
                  <Checkbox key={x.id} checked={all || sel.includes(x.id)} disabled={all} onChange={(on) => toggle(x.id, on)} label={x.name} />
                ))}
              </div>
            </>
          )}
          {errors.equipment_ids && <p className="mt-1 text-xs text-[var(--danger)]">{errors.equipment_ids}</p>}
        </div>

        {error && <p className="rounded-[14px] bg-[var(--danger-soft)] p-3 text-sm text-[var(--danger)]">{error}</p>}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn btn-outline">
            {t.common.cancel}
          </button>
          <button type="button" onClick={save} disabled={!canSave} className="btn btn-primary disabled:opacity-50">
            {pending ? c.saving : t.common.save}
          </button>
        </div>
        {member && (
          <button type="button" onClick={remove} disabled={pending} className="btn btn-ghost w-full justify-center !text-[var(--danger)]">
            {c.remove}
          </button>
        )}
      </div>
    </Sheet>
  );
}

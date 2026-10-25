"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import type { ContactSettings, SocialLink, SocialPlatform } from "@/lib/api-types";
import { saveContactAction } from "./actions";
import { SearchSelect } from "@/components/SearchSelect";

const PLATFORMS: SocialPlatform[] = [
  "instagram",
  "facebook",
  "whatsapp",
  "telegram",
  "tiktok",
  "youtube",
  "linkedin",
  "x",
  "website",
];

export function ContactEditor({ initial }: { initial: ContactSettings }) {
  const t = useT();
  const router = useRouter();
  const [phone, setPhone] = useState(initial.phone ?? "");
  const [email, setEmail] = useState(initial.email ?? "");
  const [whatsapp, setWhatsapp] = useState(initial.whatsapp ?? "");
  const [address, setAddress] = useState(initial.address ?? "");
  // Our account for tractor-job bank transfers.
  const [bank, setBank] = useState({
    bank_name: initial.bank_name ?? "",
    bank_iban: initial.bank_iban ?? "",
    bank_recipient: initial.bank_recipient ?? "",
    bank_voen: initial.bank_voen ?? "",
  });
  const setBankField = (k: keyof typeof bank) => (v: string) => {
    setBank((b) => ({ ...b, [k]: v }));
    setStatus("idle");
  };
  const [socials, setSocials] = useState<SocialLink[]>(initial.socials ?? []);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [pending, start] = useTransition();

  const platformName = (p: string) =>
    (t.admin.settings.platforms as Record<string, string>)[p] ?? p;

  function updateSocial(i: number, patch: Partial<SocialLink>) {
    setSocials((prev) => prev.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));
    setStatus("idle");
  }
  function addLink() {
    setSocials((prev) => {
      // First platform not already taken. Hard-coding "instagram" here is how
      // the list ended up with two of them.
      const free = PLATFORMS.find((p) => !prev.some((s) => s.platform === p));
      if (!free) return prev;

      return [...prev, { platform: free, url: "" }];
    });
    setStatus("idle");
  }
  function removeLink(i: number) {
    setSocials((prev) => prev.filter((_, idx) => idx !== i));
    setStatus("idle");
  }

  function save() {
    setStatus("saving");
    start(async () => {
      const r = await saveContactAction({
        phone: phone.trim() || null,
        email: email.trim() || null,
        whatsapp: whatsapp.trim() || null,
        address: address.trim() || null,
        bank_name: bank.bank_name.trim() || null,
        bank_iban: bank.bank_iban.trim() || null,
        bank_recipient: bank.bank_recipient.trim() || null,
        bank_voen: bank.bank_voen.trim() || null,
        socials: socials
          .filter((s) => s.url.trim())
          .map((s) => ({ platform: s.platform, url: s.url.trim() })),
      });
      setStatus(r.ok ? "saved" : "error");
      if (r.ok) router.refresh();
      else alert(r.message);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex h-4 items-center justify-end text-xs">
        {status === "saving" && <span className="text-[var(--muted)]">{t.admin.settings.saving}</span>}
        {status === "saved" && <span className="text-[var(--green)]">{t.admin.settings.saved}</span>}
        {status === "error" && <span className="text-[var(--danger)]">{t.admin.settings.error}</span>}
      </div>

      {/* Contact details */}
      <div className="card p-5 space-y-4">
        <TextField label={t.admin.settings.phoneLabel} type="tel" value={phone} onChange={(v) => { setPhone(v); setStatus("idle"); }} />
        <TextField label={t.admin.settings.emailLabel} type="email" value={email} onChange={(v) => { setEmail(v); setStatus("idle"); }} />
        <TextField label={t.admin.settings.whatsappLabel} type="tel" value={whatsapp} onChange={(v) => { setWhatsapp(v); setStatus("idle"); }} />
        <TextField label={t.admin.settings.addressLabel} value={address} onChange={(v) => { setAddress(v); setStatus("idle"); }} />
      </div>

      {/* Bank account: where farmers send tractor-job transfers. */}
      <div className="card p-5 space-y-4">
        <div>
          <div className="text-sm font-semibold">{t.adminEdit.bankTitle}</div>
          <p className="text-xs text-[var(--muted)]">{t.adminEdit.bankHint}</p>
        </div>
        <TextField label={t.adminEdit.bankName} value={bank.bank_name} onChange={setBankField("bank_name")} />
        <TextField label={t.adminEdit.iban} value={bank.bank_iban} onChange={setBankField("bank_iban")} />
        <TextField label={t.adminEdit.recipient} value={bank.bank_recipient} onChange={setBankField("bank_recipient")} />
        <TextField label={t.adminEdit.voenLabel} value={bank.bank_voen} onChange={setBankField("bank_voen")} />
      </div>

      {/* Social links */}
      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{t.admin.settings.socialsLabel}</span>
          <button
            type="button"
            onClick={addLink}
            disabled={socials.length >= PLATFORMS.length}
            className="btn btn-outline btn-sm disabled:opacity-40"
          >
            + {t.admin.settings.addLink}
          </button>
        </div>

        {socials.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">–</p>
        ) : (
          <div className="space-y-2">
            {socials.map((s, i) => (
              // Explicit grid tracks, not flex: `.select` carries width:100% in
              // globals.css, which beat the w-36 utility and let the dropdown
              // eat the row, leaving the URL field a sliver.
              <div
                key={i}
                className="grid grid-cols-[9rem_minmax(0,1fr)_2.25rem] items-center gap-2"
              >
                {/* Hide platforms already used on another row, so the list
                    can't end up with two Instagrams. */}
                <SearchSelect
                  value={s.platform}
                  onChange={(v) => updateSocial(i, { platform: v as SocialPlatform })}
                  ariaLabel={t.admin.settings.platform}
                  options={PLATFORMS.filter(
                    (p) => p === s.platform || !socials.some((o, j) => j !== i && o.platform === p),
                  ).map((p) => ({ value: p, label: platformName(p) }))}
                />
                <input
                  className="input"
                  value={s.url}
                  placeholder={t.admin.settings.url}
                  onChange={(e) => updateSocial(i, { url: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => removeLink(i)}
                  title={t.admin.settings.remove}
                  aria-label={t.admin.settings.remove}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--border-soft)] hover:text-[var(--danger)]"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    aria-hidden
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <button type="button" onClick={save} disabled={pending} className="btn btn-primary disabled:opacity-50">
        {pending ? t.admin.settings.saving : t.admin.settings.save}
      </button>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      <input className="input" type={type} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

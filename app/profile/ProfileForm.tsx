"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { initials } from "@/lib/format";
import { shrinkImage } from "@/lib/image-resize";
import { deleteAccountAction, updateProfileAction, uploadImageAction } from "./actions";
import { sellerProfileAction } from "@/lib/auth-actions";
import { CountryCombobox } from "@/components/CountryCombobox";
import { localizedCountries, DEFAULT_COUNTRY } from "@/lib/countries";
import type { User } from "@/lib/api-types";

export function ProfileForm({ user }: { user: User }) {
  const t = useT();
  const { locale } = useLocale();
  const countries = useMemo(() => localizedCountries(locale), [locale]);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string>(user.avatar_url ?? "");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function onDelete() {
    setDeleteError(null);
    setDeleting(true);
    start(async () => {
      const r = await deleteAccountAction();
      // On success the action redirects; only failures return here.
      setDeleting(false);
      if (!r.ok) setDeleteError(r.message ?? "");
    });
  }

  function onSubmit(formData: FormData) {
    setError(null);
    setSuccess(false);
    start(async () => {
      const r = await updateProfileAction(formData);
      if (!r.ok) setError(r.message);
      else {
        setSuccess(true);
        router.refresh();
      }
    });
  }

  return (
    <>
    <form action={onSubmit} className="p-5 space-y-4">
      {/* avatar_url is set by the image field below (upload or pasted URL). */}
      <input type="hidden" name="avatar_url" value={avatarUrl} />

      <AvatarField
        t={t}
        name={user.name}
        value={avatarUrl}
        onChange={setAvatarUrl}
        onUpload={uploadImageAction}
      />

      <Input
        name="name"
        label={t.profile.nameLabel}
        required
        placeholder={t.profile.namePh}
        defaultValue={user.name}
      />

      {/* The number is the sign-in identity, so it is shown but not editable:
          changing it needs a fresh code, and the API rejects it here. */}
      <label className="block">
        <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
          {t.profile.phoneLabel}
        </span>
        <div className="input mt-1.5 bg-[#f4f6f1] text-[var(--muted)]">{user.phone ?? "–"}</div>
      </label>

      {/* Optional contact detail. Blank clears it. */}
      <div>
        <Input
          name="email"
          label={t.login.emailOptional}
          type="email"
          autoComplete="email"
          defaultValue={user.email ?? ""}
        />
        <p className="mt-1 text-[11px] text-[var(--muted)]">{t.login.emailOptionalHint}</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Input
          name="region"
          label={t.profile.regionLabel}
          placeholder={t.profile.regionPh}
          defaultValue={user.region ?? ""}
        />
        <label className="block">
          <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
            {t.profile.countryLabel}
          </span>
          <CountryCombobox
            name="country"
            defaultValue={DEFAULT_COUNTRY}
            countries={countries}
            placeholder={t.common.search}
            disabled
          />
        </label>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
          {error}
        </div>
      )}
      {success && !error && (
        <div className="p-3 rounded-lg bg-[#e3f1e6] border border-[#bfe0c6] text-xs text-[var(--primary)]">
          {t.profile.success}
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary disabled:opacity-50"
        >
          {pending ? t.profile.saving : t.profile.save}
        </button>
      </div>
    </form>

    {/* Seller details — only for selling members. The VÖEN gates the first Goods
        sale, so this is where a member adds it after signing up. */}
    {user.is_seller && <SellerSection t={t} user={user} onSaved={() => router.refresh()} />}

    {/* Danger zone: soft-close the account (#5). */}
    <div className="border-t border-[var(--border)] p-5">
      <div className="text-sm font-semibold text-[var(--danger)]">{t.profile.dangerZone}</div>
      {deleteError && <div className="mt-2 rounded-lg bg-[#fbe1de] px-3 py-2 text-xs text-[#8a2418]">{deleteError}</div>}
      {!confirmingDelete ? (
        <button type="button" onClick={() => setConfirmingDelete(true)} className="mt-2 text-sm text-[var(--danger)] underline hover:opacity-80">
          {t.profile.deleteAccount}
        </button>
      ) : (
        <div className="mt-2 space-y-2">
          <p className="text-sm text-[var(--muted)]">{t.profile.deleteAccountConfirm}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onDelete} disabled={deleting} className="btn btn-danger btn-sm disabled:opacity-50">
              {deleting ? t.common.loading : t.profile.deleteAccount}
            </button>
            <button type="button" onClick={() => setConfirmingDelete(false)} disabled={deleting} className="btn btn-outline btn-sm">
              {t.common.cancel}
            </button>
          </div>
        </div>
      )}
    </div>
    </>
  );
}

/**
 * The supplier business identity, editable after signup. Saves to /seller-profile
 * (its own endpoint, separate from the profile form). Product types are kept as
 * they were chosen at registration; only the name and VÖEN are edited here.
 */
function SellerSection({
  t,
  user,
  onSaved,
}: {
  t: ReturnType<typeof useT>;
  user: User;
  onSaved: () => void;
}) {
  const sp = user.seller_profile ?? null;
  const [pending, start] = useTransition();
  const [businessName, setBusinessName] = useState(sp?.business_name ?? "");
  const [voen, setVoen] = useState(sp?.voen ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const categoryIds = sp?.categories?.map((c) => c.id) ?? [];

  function save() {
    setError(null);
    setSaved(false);
    start(async () => {
      const r = await sellerProfileAction({
        business_name: businessName.trim(),
        voen: voen.trim() || null,
        category_ids: categoryIds,
      });
      if (!r.ok) setError(r.message);
      else {
        setSaved(true);
        onSaved();
      }
    });
  }

  return (
    <div className="border-t border-[var(--border)] p-5 space-y-4">
      <div className="text-sm font-semibold">{t.wizard.sellerTitle}</div>
      <Input
        name="business_name"
        label={t.wizard.businessName}
        value={businessName}
        onChange={(e) => {
          setBusinessName(e.target.value);
          setSaved(false);
        }}
      />
      <div>
        <Input
          name="voen"
          label={t.wizard.voen}
          inputMode="numeric"
          placeholder="1234567890"
          value={voen}
          onChange={(e) => {
            setVoen(e.target.value.replace(/\D/g, "").slice(0, 10));
            setSaved(false);
          }}
        />
        <p className="mt-1 text-[11px] text-[var(--muted)]">{t.wizard.voenHint}</p>
      </div>
      {error && (
        <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">{error}</div>
      )}
      {saved && !error && (
        <div className="p-3 rounded-lg bg-[#e3f1e6] border border-[#bfe0c6] text-xs text-[var(--primary)]">{t.profile.success}</div>
      )}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={pending || !businessName.trim()}
          className="btn btn-primary disabled:opacity-50"
        >
          {pending ? t.profile.saving : t.profile.save}
        </button>
      </div>
    </div>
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
      <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {label}
      </span>
      <input name={name} className="input mt-1.5" {...rest} />
    </label>
  );
}

/**
 * Avatar picker: uploads the chosen file through the upload server action (which
 * forwards it to the API), shows a live preview, and also accepts a pasted URL as
 * a fallback. The resolved URL is lifted up via `onChange` and submitted in the
 * hidden `avatar_url` field. File APIs are only touched in this client component.
 */
function AvatarField({
  t,
  name,
  value,
  onChange,
  onUpload,
}: {
  t: ReturnType<typeof useT>;
  name: string;
  value: string;
  onChange: (url: string) => void;
  onUpload: (
    formData: FormData,
  ) => Promise<{ ok: true; url: string } | { ok: false; message: string }>;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleFile(file: File) {
    setErr(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", await shrinkImage(file));
      const r = await onUpload(fd);
      if (r.ok) onChange(r.url);
      else setErr(r.message);
    } catch {
      setErr(t.owner.fleet.uploadFailed);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
        {t.profile.avatarLabel}
      </span>
      <div className="mt-1.5 flex items-start gap-3">
        <div className="w-24 h-24 rounded-full overflow-hidden shrink-0 border border-[var(--border)] bg-[#eef1ea] flex items-center justify-center">
          {value ? (
            // Plain <img> on purpose – avoids next/image remote-host config.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-xl font-semibold text-[var(--muted)]">
              {initials(name)}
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
              {uploading ? t.profile.avatarUploading : t.profile.avatarUpload}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                className="btn btn-ghost btn-sm"
              >
                {t.profile.avatarRemove}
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
            placeholder="https://…"
            aria-label={t.profile.avatarLabel}
            className="input"
          />
          <p className="text-[11px] text-[var(--muted)]">{t.profile.avatarHint}</p>
          {err && <p className="text-[11px] text-[var(--danger)]">{err}</p>}
        </div>
      </div>
    </div>
  );
}

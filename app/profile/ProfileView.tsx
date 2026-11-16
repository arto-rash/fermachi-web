"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Badge, Card, Icon, InfoRow, SectionHeader, SegmentedPills, Stars, type IconName } from "@/components/ui";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { fmtDate } from "@/lib/format";
import { shrinkImage } from "@/lib/image-resize";
import { countryName } from "@/lib/countries";
import { LOCALES, LOCALE_LABEL, type Locale } from "@/lib/i18n";
import { logoutAction, sellerProfileAction } from "@/lib/auth-actions";
import { setLocaleAction } from "@/app/locale/actions";
import type { ThemeMode } from "@/lib/theme";
import type { AiPlan, User } from "@/lib/api-types";
import { deleteAccountAction, updateProfileAction, uploadImageAction } from "./actions";
import { AccountTypesCard } from "./AccountTypesCard";
import { AiPlanCard } from "./AiPlanCard";
import { roleOf } from "@/lib/role";
import { CityPicker } from "@/components/CityPicker";
import type { City } from "@/lib/cities";

/**
 * Profile, as in the app (features/profile/profile_screen.dart): a compact
 * header (photo left, name, number, stars), "Rolum" with the role card, then
 * "Tənzimləmələr": the Account card (Save appears once something changed),
 * Language and Appearance, the link cards, a red Sign out row and the danger
 * zone. On a laptop the header sits in a sticky card on the left.
 */
export function ProfileView({ user, theme, cities, aiPlan = null }: { user: User; theme: ThemeMode; cities: City[]; aiPlan?: AiPlan | null }) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const isAdmin = user.roles.includes("admin");
  const country = useMemo(() => countryName(user.country ?? "az", locale), [locale, user.country]);

  return (
    <div className="mx-auto max-w-[720px] space-y-4 pb-6 lg:grid lg:max-w-none lg:grid-cols-[340px_minmax(0,1fr)] lg:items-start lg:gap-6 lg:space-y-0">
      <div className="lg:sticky lg:top-4 lg:rounded-[20px] lg:border lg:border-[var(--border)] lg:bg-[var(--card)] lg:p-5 lg:shadow-[var(--shadow-card)]">
        <Header user={user} onSaved={() => router.refresh()} />
      </div>

      <div className="space-y-4">
      {/* One role: Fermer / Traktor sahibi. Admins have the panel instead. */}
      {!isAdmin && (
        <>
          <div className="eyebrow px-1 text-[var(--muted)]">{t.simple.myRole}</div>
          <AccountTypesCard user={user} />
        </>
      )}

      {!isAdmin && aiPlan && <AiPlanCard plan={aiPlan} />}

      <div className="eyebrow px-1 pt-2 text-[var(--muted)]">{t.tarla.settings}</div>
      <AccountCard user={user} country={country} cities={cities} onSaved={() => router.refresh()} />

      {/* MARKET (disabled): {user.is_seller && <SellerCard user={user} onSaved={() => router.refresh()} />} */}

      {/* The extras that used to sit on Əsas. */}
      <LinkCard
        rows={[
          { icon: "news", label: t.nav.news, href: "/blog" },
          { icon: "water", label: t.simple.weather, href: "/weather" },
        ]}
      />

      <Card className="p-4">
        <SectionHeader title={t.profile.language} />
        <LanguagePills />
      </Card>

      <Card className="p-4">
        <SectionHeader title={t.profile.appearance} />
        <ThemeSwitch initial={theme} />
      </Card>

      {isAdmin && (
        <LinkCard rows={[{ icon: "shield", label: t.profile.adminPanel, href: "/admin" }]} />
      )}

      <LinkCard
        rows={[
          // MARKET (disabled): { icon: "tags", label: t.nav.myListings, href: "/listings" },
          ...(roleOf(user) === "farmer" ? [{ icon: "map" as IconName, label: t.nav.myFarms, href: "/farms" }] : []),
          ...(roleOf(user) === "owner" ? [{ icon: "tractor" as IconName, label: t.nav.myTractors, href: "/equipment" }] : []),
          { icon: "card", label: t.profile.billing, href: "/profile/billing" },
          { icon: "bell", label: t.nav.notifications, href: "/notifications" },
        ]}
      />

      <LinkCard
        rows={[
          { icon: "chat", label: t.support.title, href: "/support" },
          { icon: "doc", label: t.legal.terms, href: "/terms" },
          { icon: "shield", label: t.legal.privacy, href: "/privacy" },
        ]}
      />

      {/* Sign out: the last row of the settings, in the warning rust. */}
      <form action={logoutAction}>
        <button
          type="submit"
          className="card flex w-full items-center gap-3 px-4 py-[13px] text-left text-[15px] font-bold text-[var(--amber)] active:opacity-70"
        >
          <Icon name="logout" size={20} />
          {t.common.signOut}
        </button>
      </form>

      <DangerZone />
      </div>
    </div>
  );
}

function Header({ user, onSaved }: { user: User; onSaved: () => void }) {
  const t = useT();
  const { locale } = useLocale();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const roleLabel = (r: string) => (t.profile.roles as Record<string, string>)[r] ?? r;

  // As in the app, picking a photo saves it straight away.
  async function pick(file: File) {
    setErr(null);
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("file", await shrinkImage(file));
      const up = await uploadImageAction(fd);
      if (!up.ok) return setErr(up.message);
      const body = new FormData();
      body.set("name", user.name);
      body.set("email", user.email ?? "");
      body.set("region", user.region ?? "");
      body.set("country", user.country ?? "az");
      body.set("avatar_url", up.url);
      const r = await updateProfileAction(body);
      if (!r.ok) setErr(r.message);
      else onSaved();
    } catch {
      setErr(t.owner.fleet.uploadFailed);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-2 lg:flex-col lg:text-center">
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        aria-label={t.profile.avatarUpload}
        className="relative rounded-full"
      >
        <span className={`block rounded-full ${busy ? "opacity-50" : ""}`}>
          {/* The wheat ring (E · Tarla). */}
          <span className="block rounded-full border-[3px] border-[var(--accent)] p-[2px]">
            <Avatar name={user.name} src={user.avatar_url} size={72} />
          </span>
        </span>
        <span className="absolute bottom-0.5 right-0.5 grid h-8 w-8 place-items-center rounded-full border-[3px] border-[var(--background)] bg-[var(--primary)] text-[var(--primary-foreground)]">
          <Icon name="camera" size={15} />
        </span>
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
        }}
      />
      <div className="min-w-0 flex-1 lg:flex-none">
        <div className="display truncate text-[26px] leading-tight">{user.name}</div>
        <div className="mt-0.5 text-sm font-semibold text-[var(--muted)]">{user.phone ?? "–"}</div>
        {(user.rating_count ?? 0) > 0 && (
          <div className="mt-1">
            <Stars value={user.rating_avg} count={user.rating_count ?? undefined} />
          </div>
        )}
      </div>
      {err && <p className="basis-full text-xs text-[var(--danger)]">{err}</p>}
      <div className="flex basis-full flex-wrap items-center gap-1.5 lg:justify-center">
        {user.roles.map((r) => (
          <Badge key={r} tone={r === "admin" ? "gray" : "green"}>
            {roleLabel(r)}
          </Badge>
        ))}
        {user.created_at && (
          <span className="text-xs text-[var(--muted)]">
            {t.profile.memberSince}: {fmtDate(user.created_at, locale)}
          </span>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  type = "text",
  inputMode,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string | null;
  type?: string;
  inputMode?: "numeric" | "email";
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold">{label}</span>
      <input
        className={`input mt-1.5 ${error ? "border-[var(--danger)]" : ""}`}
        type={type}
        inputMode={inputMode}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {hint && <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-[var(--danger)]">{error}</span>}
    </label>
  );
}

function AccountCard({ user, country, cities, onSaved }: { user: User; country: string; cities: City[]; onSaved: () => void }) {
  const t = useT();
  const [name, setName] = useState(user.name);
  const [region, setRegion] = useState(user.region ?? "");
  const [email, setEmail] = useState(user.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const dirty = name.trim() !== user.name || region !== (user.region ?? "") || email.trim() !== (user.email ?? "");
  // One of Azerbaijan's places (GET /cities); the region is its slug.
  const place = cities.find((c) => c.slug === region) ?? null;
  const edit = (set: (v: string) => void) => (v: string) => {
    set(v);
    setSaved(false);
    setError(null);
  };

  function save() {
    const fd = new FormData();
    fd.set("name", name.trim());
    fd.set("region", region);
    fd.set("email", email.trim());
    fd.set("country", user.country ?? "az");
    fd.set("avatar_url", user.avatar_url ?? "");
    start(async () => {
      const r = await updateProfileAction(fd);
      if (!r.ok) setError(r.message);
      else {
        setSaved(true);
        onSaved();
      }
    });
  }

  return (
    <Card className="space-y-3 p-4">
      <SectionHeader title={t.profile.accountTitle} />
      <Field label={t.profile.nameLabel} placeholder={t.profile.namePh} value={name} onChange={edit(setName)} />
      <div>
        <span className="mb-1 block text-[13px] font-semibold">{t.profile.regionLabel}</span>
        <CityPicker
          cities={cities}
          value={place ? { slug: place.slug, lat: place.lat, lng: place.lng, exact: false } : null}
          onChange={(v) => edit(setRegion)(v?.slug ?? "")}
          exactNote={false}
        />
      </div>
      {/* Fixed to Azerbaijan for now, as in the app. */}
      <InfoRow icon="flag" label={t.profile.countryLabel} value={country} />
      <Field
        label={t.login.emailOptional}
        hint={t.login.emailOptionalHint}
        placeholder="you@example.com"
        type="email"
        inputMode="email"
        value={email}
        onChange={edit(setEmail)}
        error={error}
      />
      {dirty && (
        <button type="button" onClick={save} disabled={pending || !name.trim()} className="btn btn-primary w-full justify-center disabled:opacity-50">
          {pending ? t.profile.saving : t.common.save}
        </button>
      )}
      {saved && !dirty && <p className="text-[13px] text-[var(--primary)]">{t.profile.contactSaved}</p>}
    </Card>
  );
}

/** The VÖEN gates the first Goods sale, so this is where a member adds it. */
// MARKET (disabled): shown again for sellers when the marketplace returns.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function SellerCard({ user, onSaved }: { user: User; onSaved: () => void }) {
  const t = useT();
  const sp = user.seller_profile ?? null;
  const orig = { name: sp?.business_name ?? "", voen: sp?.voen ?? "" };
  const [businessName, setBusinessName] = useState(orig.name);
  const [voen, setVoen] = useState(orig.voen);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const dirty = businessName.trim() !== orig.name || voen.trim() !== orig.voen;

  function save() {
    setError(null);
    start(async () => {
      const r = await sellerProfileAction({
        business_name: businessName.trim(),
        voen: voen.trim() || null,
        category_ids: sp?.categories?.map((c) => c.id) ?? [],
      });
      if (!r.ok) setError(r.message);
      else {
        setSaved(true);
        onSaved();
      }
    });
  }

  return (
    <Card className="space-y-3 p-4">
      <SectionHeader title={t.wizard.sellerTitle} />
      <Field
        label={t.wizard.businessName}
        placeholder="AqroTexnika MMC"
        value={businessName}
        onChange={(v) => {
          setBusinessName(v);
          setSaved(false);
        }}
      />
      <Field
        label={t.wizard.voen}
        hint={t.wizard.voenHint}
        placeholder="1234567890"
        inputMode="numeric"
        value={voen}
        error={error}
        onChange={(v) => {
          setVoen(v.replace(/\D/g, "").slice(0, 10));
          setSaved(false);
        }}
      />
      {!voen.trim() && !dirty && <p className="text-[13px] text-[var(--amber)]">{t.profile.voenNeededToSell}</p>}
      {dirty && businessName.trim() && (
        <button type="button" onClick={save} disabled={pending} className="btn btn-primary w-full justify-center disabled:opacity-50">
          {pending ? t.profile.saving : t.common.save}
        </button>
      )}
      {saved && !dirty && <p className="text-[13px] text-[var(--primary)]">{t.profile.contactSaved}</p>}
    </Card>
  );
}

function LanguagePills() {
  const { locale } = useLocale();
  const router = useRouter();
  const [, start] = useTransition();
  return (
    <SegmentedPills<Locale>
      value={locale}
      onChange={(l) =>
        start(async () => {
          await setLocaleAction(l);
          router.refresh();
        })
      }
      options={LOCALES.map((l) => ({ value: l, label: LOCALE_LABEL[l] }))}
    />
  );
}

function LinkCard({ rows }: { rows: { icon: IconName; label: string; href: string }[] }) {
  return (
    <Card className="divide-soft px-4">
      {rows.map((r) => (
        <Link key={r.href} href={r.href} className="flex items-center gap-3 py-[13px] active:opacity-60">
          <Icon name={r.icon} size={20} className="shrink-0 text-[var(--subtle)]" />
          <span className="min-w-0 flex-1 truncate text-[15px] font-bold">{r.label}</span>
          <Icon name="chevronForward" size={16} className="text-[var(--muted)]" />
        </Link>
      ))}
    </Card>
  );
}

/** Account deletion must be discoverable in-app (store policy). */
function DangerZone() {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="rounded-[20px] border border-[var(--danger)] p-4">
      <div className="text-[13px] font-extrabold uppercase tracking-[0.5px] text-[var(--danger)]">{t.profile.dangerZone}</div>
      <p className="mt-2 text-[13px] text-[var(--muted)]">{t.profile.deleteAccountConfirm}</p>
      {error && <p className="mt-2 text-xs text-[var(--danger)]">{error}</p>}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            if (!confirming) return setConfirming(true);
            start(async () => {
              // On success the action redirects; only failures return here.
              const r = await deleteAccountAction();
              if (!r.ok) setError(r.message ?? "");
            });
          }}
          className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-[var(--danger)] py-3 text-base font-bold text-[var(--card)] disabled:opacity-50"
        >
          <Icon name="trash" size={18} />
          {pending ? t.common.loading : t.profile.deleteAccount}
        </button>
        {confirming && !pending && (
          <button type="button" onClick={() => setConfirming(false)} className="btn btn-outline">
            {t.common.cancel}
          </button>
        )}
      </div>
    </div>
  );
}

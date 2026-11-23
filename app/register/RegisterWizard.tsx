"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type ChangeEvent } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  mdiBucketOutline,
  mdiCow,
  mdiCorn,
  mdiFoodApple,
  mdiPackageVariantClosed,
  mdiSprout,
  mdiSpray,
  mdiSteering,
  mdiTractorVariant,
} from "@mdi/js";
import { useLocale, useT } from "@/components/LocaleProvider";
import { AuthReason } from "@/components/AuthReason";
import { StepDots, WizardBar } from "@/components/Wizard";
import { Icon } from "@/components/ui";
import { loginHref, type GuestReason } from "@/lib/guest";
import { EyeToggle } from "@/components/EyeToggle";
import { OtpInput, ResendTimer } from "@/components/OtpInput";
import { PhoneField } from "@/components/PhoneField";
import { SectorIcon } from "@/components/SectorIcon";
import { azUpper } from "@/lib/format";
import { tSector } from "@/lib/i18n";
import {
  createOnboardingFarmAction,
  registerUserAction,
  requestOtpAction,
  sellerProfileAction,
  uploadAndSetAvatarAction,
  verifyOtpAction,
} from "@/lib/auth-actions";
import type { Category, Sector } from "@/lib/api-types";
import { Checkbox } from "@/components/Checkbox";

/** An @mdi glyph per top-level Goods category (they carry no icon of their own). */
const GOODS_ICON: Record<string, string> = {
  seed: mdiSprout,
  fertilizer: mdiBucketOutline,
  feed: mdiCorn,
  produce: mdiFoodApple,
  livestock: mdiCow,
  "plant-protection": mdiSpray,
};

/** The wizard branches on the role step; steps are derived, not a fixed count. */
type StepKey = "credentials" | "otp" | "role" | "farming" | "seller" | "photo" | "location";

// MapLibre is client-only; load with ssr disabled (same as FarmDialog).
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] rounded-xl border border-[var(--border)] bg-[var(--border-soft)] animate-pulse" />
  ),
});

const FALLBACK_CENTER = { lat: 40.4093, lng: 49.8671 }; // Baku, AZ
type Pt = { lat: number; lng: number };

export function RegisterWizard({
  sectors,
  goodsCategories = [],
  next,
  reason,
}: {
  sectors: Sector[];
  goodsCategories?: Category[];
  /** Where to land after signing up (a gated action the guest came from). */
  next?: string | null;
  /** What they were trying to do, so step 1 can say why an account is needed. */
  reason?: GuestReason;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [step, setStep] = useState(1);

  // Credentials. The phone is the account identity; email is optional and can
  // just as well be added later from Profile.
  const [name, setName] = useState("");
  const [surname, setSurname] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [accepted, setAccepted] = useState(false);

  // The SMS code. `otpToken` is the proof that the number is theirs; without it
  // the account cannot be created at all.
  const [code, setCode] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(60);

  // One role per account: farmer, tractor owner or driver (MARKET (disabled):
  // the supplier role is gone). An owner also says whether they drive.
  const [role, setRole] = useState({ farmer: false, seller: false, owner: false, operator: false });
  const [drivesSelf, setDrivesSelf] = useState<boolean | null>(null);
  const pickRole = (r: "farmer" | "owner" | "operator") => {
    setRole({ farmer: r === "farmer", seller: false, owner: r === "owner", operator: r === "operator" });
    if (r !== "owner") setDrivesSelf(null);
  };

  // Optional profile photo (a File until the account exists, then uploaded).
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function onAvatarFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) {
      setAvatarFile(f);
      setAvatarPreview(URL.createObjectURL(f));
    }
  }

  // Farming — production sectors (farmers only).
  const [picked, setPicked] = useState<number[]>([]);
  const toggleSector = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // Seller — minimal business identity (suppliers only).
  const [businessName, setBusinessName] = useState("");
  const [voen, setVoen] = useState("");
  const [productCats, setProductCats] = useState<number[]>([]);
  const toggleProduct = (id: number) =>
    setProductCats((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // Location
  const [point, setPoint] = useState<Pt | null>(null);
  const [locating, setLocating] = useState(false);
  const [geoDenied, setGeoDenied] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const located = useRef(false);

  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const steps = useMemo<StepKey[]>(
    () => [
      "credentials",
      "otp",
      "role",
      // KISS: no sector or seller steps; the farm comes from the location.
      "photo",
      "location",
    ],
    [],
  );
  const total = steps.length;
  const stepKey = steps[Math.min(step, total) - 1];

  function locate(fallbackOnFail: boolean) {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGeoDenied(true);
      if (fallbackOnFail) setPoint(FALLBACK_CENTER);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoint(p);
        setMapKey((k) => k + 1);
        setLocating(false);
        setGeoDenied(false);
      },
      () => {
        setGeoDenied(true);
        setLocating(false);
        if (fallbackOnFail) setPoint(FALLBACK_CENTER);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60_000 },
    );
  }

  // Auto-locate the first time the user reaches the location step.
  useEffect(() => {
    if (stepKey !== "location" || located.current) return;
    located.current = true;
    const id = setTimeout(() => locate(true), 0);
    return () => clearTimeout(id);
  }, [stepKey]);

  function onPointPicked(p: Pt) {
    setPoint(p);
  }

  function validateStep1(): boolean {
    const next: Record<string, string> = {};
    // Say exactly what's missing: a short password used to read as "name,
    // phone and password are required" with all three filled in.
    if (!name.trim()) next.name = t.login.fieldRequired;
    if (!surname.trim()) next.surname = t.login.fieldRequired;
    if (!phone.trim()) next.phone = t.login.fieldRequired;
    if (password.length < 8) next.password = t.login.minPassword;
    if (password !== confirm) next.confirm = t.login.passMismatch;
    if (!accepted) next.accept = t.legal.mustAccept;
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  /**
   * Ask for a code. Doubles as the step-1 gate: the API refuses a number that is
   * already registered (and sends no SMS), so a taken number surfaces here rather
   * than after more steps. A 422 is also how the resend cooldown and the
   * per-number daily cap come back.
   */
  async function sendCode(): Promise<boolean> {
    const res = await requestOtpAction(phone, "register");
    if (!res.ok) {
      setError(res.message);
      if (res.fieldErrors) {
        const fe: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.fieldErrors)) fe[k] = v.join(", ");
        setFieldErrors((prev) => ({ ...prev, ...fe }));
      }
      return false;
    }
    if (res.resendIn != null) setResendIn(res.resendIn);
    return true;
  }

  function verifyCode(entered: string) {
    setFieldErrors((p) => ({ ...p, code: "" }));
    startTransition(async () => {
      const res = await verifyOtpAction(phone, entered, "register");
      if (!res.ok || !res.token) {
        setCode("");
        setFieldErrors((p) => ({ ...p, code: res.ok ? t.login.otpInvalid : res.fieldErrors?.code?.join(", ") ?? res.message }));
        return;
      }
      setOtpToken(res.token);
      // OTP is always index 2, so the role step is always index 3.
      setStep(3);
    });
  }

  function goNext() {
    setError(null);
    if (stepKey === "credentials") {
      if (!validateStep1()) return;
      startTransition(async () => {
        if (await sendCode()) setStep(2);
      });
      return;
    }
    if (stepKey === "otp") {
      if (code.length === 6) verifyCode(code);
      return;
    }
    if (stepKey === "role") {
      if (!role.farmer && !role.owner && !role.operator) {
        setFieldErrors((p) => ({ ...p, role: t.wizard.rolePickOne }));
        return;
      }
      if (role.owner && drivesSelf === null) {
        setFieldErrors((p) => ({ ...p, role: t.simple.drivesSelfQ }));
        return;
      }
      setFieldErrors((p) => ({ ...p, role: "" }));
      setStep((s) => s + 1);
      return;
    }
    if (stepKey === "seller") {
      if (!businessName.trim()) {
        setFieldErrors((p) => ({ ...p, business_name: t.login.needsNameEmailPass }));
        return;
      }
      setFieldErrors((p) => ({ ...p, business_name: "" }));
      setStep((s) => s + 1);
      return;
    }
    if (step < total) setStep((s) => s + 1);
    else finish(true);
  }

  function goBack() {
    setError(null);
    if (stepKey === "otp") {
      // Going back to edit the number invalidates the code that was sent to the
      // old one, so drop it rather than leave a stale digit in the boxes.
      setCode("");
      setFieldErrors((p) => ({ ...p, code: "" }));
    }
    setStep((s) => s - 1);
  }

  /** Ad and soyad, saved as one name. */
  function fullName(): string {
    return `${name.trim()} ${surname.trim()}`.trim();
  }

  function farmName(): string {
    const n = fullName();
    return locale === "en" ? `${n}'s farm` : locale === "ru" ? `Ферма ${n}` : `${n} təsərrüfatı`;
  }

  function finish(withFarm: boolean) {
    // Unreachable via the UI (Skip only shows from the photo step, past the
    // code), but the account must never be attempted without proof of the
    // number, so bail to the code rather than send a request that cannot succeed.
    if (!otpToken) {
      setStep(2);
      return;
    }
    setError(null);
    startTransition(async () => {
      const res = await registerUserAction({
        name: fullName(),
        phone,
        otp_token: otpToken,
        password,
        password_confirmation: confirm,
        // No region sent: the server picks the place nearest the home point
        // (config/cities.php), as for the farm below.
        country: "AZ",
        locale,
        is_farmer: role.farmer,
        is_seller: role.seller,
        is_tractor_owner: role.owner,
        is_operator: role.operator,
        ...(point ? { home_lat: point.lat, home_lng: point.lng } : {}),
        accept_terms: accepted,
      });
      if (!res.ok) {
        setError(res.message);
        const fe: Record<string, string> = {};
        for (const [k, v] of Object.entries(res.fieldErrors ?? {})) fe[k] = v.join(", ");
        setFieldErrors(fe);
        // An expired or spent token means the number has to be proven again;
        // bouncing to step 1 would only make them retype everything.
        if (fe.otp_token) {
          setOtpToken(null);
          setCode("");
          setStep(2);
        } else {
          setStep(1);
        }
        return;
      }
      // The account exists: one sign_up event for the marketing team's Google
      // Tag Manager (TikTok ads optimise on it). Names are fixed by their tags.
      // Only here, never on errors, the SMS code or login.
      const w = window as unknown as { dataLayer?: Record<string, unknown>[] };
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({
        event: "sign_up",
        user_role: [
          role.farmer && "farmer",
          role.seller && "seller",
          role.owner && "tractor_owner",
          role.operator && "operator",
        ].filter(Boolean).join(","),
        phone,
        ...(res.userId != null ? { user_id: res.userId } : {}),
      });
      // Everything below runs now that the account exists (cookie set); all
      // best-effort, since each is addable later from the profile page.
      if (avatarFile) {
        const fd = new FormData();
        fd.append("file", avatarFile);
        await uploadAndSetAvatarAction(fd).catch(() => undefined);
      }
      if (role.seller && businessName.trim()) {
        await sellerProfileAction({
          business_name: businessName.trim(),
          voen: voen.trim() || null,
          category_ids: productCats,
        }).catch(() => undefined);
      }
      if (withFarm && role.farmer && point) {
        await createOnboardingFarmAction({
          name: farmName(),
          latitude: point.lat,
          longitude: point.lng,
          sector_ids: picked,
        }).catch(() => undefined);
      }
      // Back to whatever they were trying to do before signing up. A new
      // tractor owner or driver finishes their setup first, on the one owner
      // form (a driver drives): nothing on the tractor side opens until an
      // admin has checked it.
      router.push(role.owner ? `/tractor/owner?drives=${drivesSelf ? 1 : 0}` : role.operator ? "/tractor/owner?drives=1" : (next ?? "/"));
    });
  }

  const TITLES: Record<StepKey, { title: string; subtitle: string }> = {
    credentials: { title: t.login.createTitle, subtitle: t.login.createBlurb },
    otp: { title: t.login.otpTitle, subtitle: t.login.otpSentTo(phone) },
    role: { title: t.simple.whoAreYou, subtitle: "" },
    farming: { title: t.wizard.sectorsTitle, subtitle: t.wizard.sectorsHint },
    seller: { title: t.wizard.sellerTitle, subtitle: t.wizard.sellerHint },
    photo: { title: t.wizard.photoTitle, subtitle: t.wizard.photoHint },
    location: { title: t.wizard.locationTitle, subtitle: t.wizard.locationHint },
  };
  const { title, subtitle } = TITLES[stepKey];
  const mapCenter = point ?? FALLBACK_CENTER;
  const canSkip = stepKey === "photo" || stepKey === "location";

  const back = () => (step > 1 ? goBack() : router.push(loginHref(next, reason)));

  return (
    <div>
      {/* The app's green step header: back and skip, the step's title and
          hint. Full bleed on phones; plain text beside the brand panel on a
          laptop. */}
      <div className="rounded-b-[26px] bg-[var(--auth-green)] px-6 pb-4 pt-4 text-white lg:rounded-none lg:bg-transparent lg:px-0 lg:pt-0 lg:text-[var(--foreground)]">
        <div className="flex items-center justify-between pr-[150px] lg:pr-0">
          <button type="button" onClick={back} className="-ml-1.5 flex min-h-11 items-center gap-1 px-1.5 text-[13px] text-white/90 lg:text-[var(--muted)]">
            <Icon name="chevronForward" size={20} className="rotate-180" />
            {t.common.back}
          </button>
          {/* Only the polish tail (photo/location) is skippable. */}
          {canSkip && (
            <button type="button" onClick={() => finish(false)} disabled={pending} className="min-h-11 px-1.5 text-[13px] font-bold disabled:opacity-50 lg:text-[var(--primary)]">
              {t.wizard.skip}
            </button>
          )}
        </div>
        <h1 className="display mt-2 text-[28px]">{title}</h1>
        <p className="mt-1 text-[13px] text-white/85 lg:text-[var(--muted)]">{subtitle}</p>
      </div>

      <StepDots step={step} total={total} />

      <div className="animate-rise space-y-4 px-6 pb-6 lg:px-0" key={stepKey}>
      {stepKey === "credentials" && <AuthReason reason={reason} />}

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-sm text-[var(--red)]">{error}</div>
      )}

      {stepKey === "credentials" && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <FieldRow label={t.login.firstName} value={name} onChange={setName} error={fieldErrors.name} placeholder={t.login.firstNamePh} autoComplete="given-name" />
            <FieldRow label={t.login.lastName} value={surname} onChange={setSurname} error={fieldErrors.surname} placeholder={t.login.lastNamePh} autoComplete="family-name" />
          </div>
          <p className="-mt-1 text-xs text-[var(--muted)]">{t.login.nameHint}</p>
          <PhoneField label={t.login.phone} value={phone} onChangeE164={setPhone} error={fieldErrors.phone} />
          <p className="text-xs text-[var(--muted)]">{t.login.phoneHint}</p>
          <FieldRow label={t.login.password} type="password" value={password} onChange={setPassword} error={fieldErrors.password} hint={t.login.minPassword} autoComplete="new-password" />
          <FieldRow label={t.login.confirmPassword} type="password" value={confirm} onChange={setConfirm} error={fieldErrors.confirm} autoComplete="new-password" />

          <div className="flex items-center gap-2.5">
            <Checkbox
              checked={accepted}
              onChange={setAccepted}
              ariaLabel={`${t.legal.acceptPrefix} ${t.legal.terms} ${t.legal.agreeAnd} ${t.legal.privacy}`}
            />
            <span className="text-xs text-[var(--muted)] leading-relaxed">
              {t.legal.acceptPrefix ? `${t.legal.acceptPrefix} ` : ""}
              <a href="/terms" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.terms}</a>{" "}
              {t.legal.agreeAnd}{" "}
              <a href="/privacy" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.privacy}</a>
              {t.legal.acceptSuffix}
            </span>
          </div>
          {fieldErrors.accept && <p className="text-xs text-[var(--danger)]">{fieldErrors.accept}</p>}
        </div>
      )}

      {stepKey === "otp" && (
        <div className="space-y-4 py-2">
          <OtpInput
            value={code}
            onChange={setCode}
            error={fieldErrors.code || undefined}
            // Six digits in means there is nothing left to decide, so submit
            // rather than make them reach for Confirm.
            onComplete={verifyCode}
          />
          <ResendTimer
            seconds={resendIn}
            onResend={() => {
              setCode("");
              setFieldErrors((p) => ({ ...p, code: "" }));
              startTransition(async () => {
                await sendCode();
              });
            }}
          />
          <button type="button" onClick={goBack} className="w-full text-center text-sm font-semibold text-[var(--primary)] hover:underline">
            {t.login.otpWrongNumber}
          </button>
        </div>
      )}

      {stepKey === "role" && (
        <div className="space-y-3">
          <RoleCard iconPath={mdiSprout} title={t.simple.roleFarmer} desc={t.simple.roleFarmerSub} on={role.farmer} onClick={() => pickRole("farmer")} />
          <RoleCard iconPath={mdiTractorVariant} title={t.simple.roleOwner} desc={t.simple.roleOwnerSub} on={role.owner} onClick={() => pickRole("owner")} />
          <RoleCard iconPath={mdiSteering} title={t.simple.roleDriver} desc={t.simple.roleDriverSub} on={role.operator} onClick={() => pickRole("operator")} />
          {role.owner && (
            <div className="card space-y-2.5 p-4">
              <div className="text-base font-extrabold">{t.simple.drivesSelfQ}</div>
              <div className="flex gap-2">
                {([true, false] as const).map((v) => (
                  <button
                    key={String(v)}
                    type="button"
                    aria-pressed={drivesSelf === v}
                    onClick={() => setDrivesSelf(v)}
                    className={`flex-1 rounded-full border py-2.5 text-[15px] font-bold ${
                      drivesSelf === v ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]" : "border-[var(--border)] bg-[var(--card)]"
                    }`}
                  >
                    {v ? t.simple.yes : t.simple.no}
                  </button>
                ))}
              </div>
            </div>
          )}
          {fieldErrors.role && <p className="text-xs text-[var(--danger)]">{fieldErrors.role}</p>}
        </div>
      )}

      {stepKey === "farming" && (
        <div className="grid grid-cols-2 gap-3">
          {sectors.map((s) => {
            const on = picked.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => toggleSector(s.id)}
                aria-pressed={on}
                className={`relative card p-4 flex flex-col items-center gap-2 text-center transition ${on ? "ring-2 ring-[var(--primary)] border-[var(--primary)]" : "hover:border-[var(--primary)]"}`}
              >
                {on && (
                  <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-[11px]">✓</span>
                )}
                <span className={`w-12 h-12 rounded-2xl flex items-center justify-center ${on ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--primary-soft)] text-[var(--primary)]"}`}>
                  <SectorIcon name={s.icon} size={26} />
                </span>
                <span className="text-sm font-semibold text-[var(--foreground)] leading-tight">{tSector(t, s.slug, s.name)}</span>
              </button>
            );
          })}
        </div>
      )}

      {stepKey === "seller" && (
        <div className="space-y-4">
          <FieldRow label={t.wizard.businessName} value={businessName} onChange={setBusinessName} error={fieldErrors.business_name} />
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.wizard.voen}</span>
            <input
              inputMode="numeric"
              value={voen}
              onChange={(e) => setVoen(e.target.value.replace(/\D/g, "").slice(0, 10))}
              placeholder="1234567890"
              className="input mt-1.5"
            />
            <span className="mt-1 block text-xs text-[var(--muted)]">{t.wizard.voenHint}</span>
          </label>

          {goodsCategories.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold text-[var(--foreground)]">{t.wizard.productTypes}</p>
              <div className="grid grid-cols-2 gap-3">
                {goodsCategories.map((c) => {
                  const on = productCats.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleProduct(c.id)}
                      aria-pressed={on}
                      className={`relative card p-4 flex flex-col items-center gap-2 text-center transition ${on ? "ring-2 ring-[var(--primary)] border-[var(--primary)]" : "hover:border-[var(--primary)]"}`}
                    >
                      {on && (
                        <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] flex items-center justify-center text-[11px]">✓</span>
                      )}
                      <span className={`w-12 h-12 rounded-2xl flex items-center justify-center ${on ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--primary-soft)] text-[var(--primary)]"}`}>
                        <svg viewBox="0 0 24 24" width={26} height={26} fill="currentColor" aria-hidden>
                          <path d={GOODS_ICON[c.slug] ?? mdiPackageVariantClosed} />
                        </svg>
                      </span>
                      <span className="text-sm font-semibold text-[var(--foreground)] leading-tight">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {stepKey === "photo" && (
        <div className="flex flex-col items-center gap-2 py-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative rounded-full"
            aria-label={t.profile.avatarUpload}
          >
            <div className="w-28 h-28 rounded-full overflow-hidden border-2 border-[var(--primary)] bg-[var(--border-soft)] flex items-center justify-center">
              {avatarPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarPreview} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="text-3xl font-semibold text-[var(--muted)]">
                  {name.trim() ? azUpper(name.trim()[0]) : "?"}
                </span>
              )}
            </div>
            <span className="absolute bottom-1 right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[var(--primary)] text-[var(--primary-foreground)]">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </span>
          </button>
          <span className="text-sm text-[var(--muted)]">{t.profile.avatarUpload}</span>
          <input ref={fileRef} type="file" accept="image/*" onChange={onAvatarFile} className="hidden" />
        </div>
      )}

      {stepKey === "location" && (
        <div className="space-y-2">
          <div className="flex items-center justify-end">
            <button type="button" onClick={() => locate(false)} disabled={locating} className="btn btn-outline btn-sm disabled:opacity-50">
              {locating ? t.map.locating : t.map.useCurrentLocation}
            </button>
          </div>
          <FarmMap key={`pt-${mapKey}`} mode="point" height={300} center={mapCenter} initialPoint={point} onPoint={onPointPicked} />
          {geoDenied && <p className="text-xs text-[var(--muted)]">{t.map.locationDenied}</p>}
        </div>
      )}

      </div>

      <div className="lg:px-0">
        <WizardBar
          rail={false}
          onBack={step > 1 ? goBack : undefined}
          nextLabel={stepKey === "otp" ? t.login.otpConfirm : step < total ? t.wizard.next : t.wizard.finish}
          nextIcon={step < total ? "chevronForward" : "check"}
          disabled={stepKey === "credentials" && !accepted}
          loading={pending}
          onNext={goNext}
        />
      </div>
    </div>
  );
}

/** A large selectable card for the "who are you?" step. */
function RoleCard({
  iconPath,
  title,
  desc,
  on,
  onClick,
}: {
  iconPath: string;
  title: string;
  desc: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`w-full card p-4 flex items-center gap-4 text-left transition ${on ? "ring-2 ring-[var(--primary)] border-[var(--primary)]" : "hover:border-[var(--primary)]"}`}
    >
      <span className={`w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center ${on ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "bg-[var(--primary-soft)] text-[var(--primary)]"}`}>
        <svg viewBox="0 0 24 24" width={30} height={30} fill="currentColor" aria-hidden>
          <path d={iconPath} />
        </svg>
      </span>
      <span className="flex-1">
        <span className="block text-base font-extrabold text-[var(--foreground)]">{title}</span>
        <span className="block text-sm text-[var(--muted)] mt-0.5">{desc}</span>
      </span>
      <span className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-[13px] ${on ? "bg-[var(--primary)] border-[var(--primary)] text-[var(--primary-foreground)]" : "border-[var(--border)] text-transparent"}`}>
        ✓
      </span>
    </button>
  );
}

function FieldRow({
  label,
  value,
  onChange,
  error,
  hint,
  type = "text",
  autoComplete,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  /** Shown under the field until there's an error. */
  hint?: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
}) {
  const [reveal, setReveal] = useState(false);
  const isPassword = type === "password";
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{label}</span>
      <div className="relative mt-1.5">
        <input
          type={isPassword && reveal ? "text" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`input ${isPassword ? "pr-11" : ""}`}
        />
        {isPassword && <EyeToggle reveal={reveal} onToggle={() => setReveal((v) => !v)} />}
      </div>
      {error ? (
        <span className="mt-1 block text-xs text-[var(--danger)]">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span>
      ) : null}
    </label>
  );
}

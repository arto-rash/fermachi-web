"use client";

import { useActionState, useMemo, useState } from "react";
import { loginAction, registerAction, type AuthState } from "./actions";
import { useLocale, useT } from "@/components/LocaleProvider";
import { CountryCombobox } from "@/components/CountryCombobox";
import { localizedCountries, DEFAULT_COUNTRY } from "@/lib/countries";

// Seeded demo accounts (all password `password`) for one-tap testing.
// Three interchangeable members (anyone can both buy and sell) plus an admin —
// sign in as one to order another's listing, then as that one to accept.
const DEMO_ACCOUNTS = [
  { email: "uzv1@fermachi.test", label: "Üzv 1" },
  { email: "uzv2@fermachi.test", label: "Üzv 2" },
  { email: "uzv3@fermachi.test", label: "Üzv 3" },
  { email: "admin@fermachi.test", label: "Admin" },
] as const;

export function LoginForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const t = useT();
  const { locale } = useLocale();
  const countries = useMemo(() => localizedCountries(locale), [locale]);
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [accepted, setAccepted] = useState(false);
  const [loginState, loginRun, loginPending] = useActionState<AuthState | null, FormData>(
    loginAction,
    null,
  );
  const [regState, regRun, regPending] = useActionState<AuthState | null, FormData>(
    registerAction,
    null,
  );

  const state = mode === "login" ? loginState : regState;
  const pending = mode === "login" ? loginPending : regPending;

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight">
          {mode === "login" ? t.login.welcomeBack : t.login.createTitle}
        </h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          {mode === "login" ? t.login.welcomeBlurb : t.login.createBlurb}
        </p>
      </div>

      {/* Pill segmented switch, same voice as the mobile toggles. */}
      <div className="flex gap-1 p-1 rounded-full mb-6 bg-[#eef1ea]">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 text-sm font-semibold rounded-full py-2.5 transition-colors ${
            mode === "login" ? "bg-white text-[var(--primary)] shadow-sm" : "text-[var(--muted)]"
          }`}
        >
          {t.login.signIn}
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`flex-1 text-sm font-semibold rounded-full py-2.5 transition-colors ${
            mode === "register" ? "bg-white text-[var(--primary)] shadow-sm" : "text-[var(--muted)]"
          }`}
        >
          {t.login.register}
        </button>
      </div>

      {state && !state.ok && (
        <div className="mb-4 p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-sm text-[#8a2418]">
          {state.message}
          {state.fieldErrors && (
            <ul className="mt-2 list-disc pl-5 text-xs">
              {Object.entries(state.fieldErrors).map(([field, msgs]) => (
                <li key={field}>
                  <span className="font-semibold">{field}:</span> {msgs.join(", ")}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {mode === "login" ? (
        <>
        <form action={loginRun} className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.email}
            </span>
            <input
              name="email"
              type="email"
              required
              className="input mt-1.5"
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.password}
            </span>
            <input
              name="password"
              type="password"
              required
              className="input mt-1.5"
              autoComplete="current-password"
            />
          </label>
          <button type="submit" disabled={pending} className="btn btn-primary w-full mt-2 disabled:opacity-60">
            {pending ? t.login.signingIn : t.login.signIn}
          </button>
        </form>
        <div className="mt-5">
          <div className="mb-1 block text-sm font-semibold text-[var(--foreground)] mb-2">
            {t.login.demoTitle}
          </div>
          <div className="flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((d) => (
              <form key={d.email} action={loginRun}>
                <input type="hidden" name="email" value={d.email} />
                <input type="hidden" name="password" value="password" />
                <button
                  type="submit"
                  disabled={pending}
                  title={d.email}
                  className="btn btn-outline btn-sm disabled:opacity-60"
                >
                  {d.label}
                </button>
              </form>
            ))}
          </div>
        </div>
        </>
      ) : (
        <form action={regRun} className="space-y-3">
          {/* Everyone joins as a member (buy + sell); a one-option select was noise. */}
          <input type="hidden" name="role" value="member" />
          {/* Sign-up language so the confirmation email matches the UI locale. */}
          <input type="hidden" name="locale" value={locale} />
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.fullName}
            </span>
            <input name="name" required className="input mt-1.5" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.email}
            </span>
            <input name="email" type="email" required className="input mt-1.5" autoComplete="email" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.phone}
            </span>
            <input
              name="phone"
              type="tel"
              defaultValue="+994 "
              className="input mt-1.5"
              placeholder="+994 50 123 45 67"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                {t.login.regionLabel}
              </span>
              <input name="region" className="input mt-1.5" placeholder={t.login.regionPlaceholder} />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
                {t.login.countryLabel}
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
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.password}
            </span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              className="input mt-1.5"
              autoComplete="new-password"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">
              {t.login.confirmPassword}
            </span>
            <input
              name="password_confirmation"
              type="password"
              required
              minLength={8}
              className="input mt-1.5"
              autoComplete="new-password"
            />
          </label>
          {/* Explicit, required consent. Gates the submit; the API enforces it too. */}
          <div className="flex items-start gap-2.5 pt-1">
            <input
              type="checkbox"
              name="accept_terms"
              required
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              aria-label={`${t.legal.acceptPrefix} ${t.legal.terms} ${t.legal.agreeAnd} ${t.legal.privacy}`}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--primary)]"
            />
            <span className="text-xs text-[var(--muted)] leading-relaxed">
              {t.legal.acceptPrefix ? `${t.legal.acceptPrefix} ` : ""}
              <a href="/terms" target="_blank" className="underline hover:text-[var(--foreground)]">
                {t.legal.terms}
              </a>{" "}
              {t.legal.agreeAnd}{" "}
              <a href="/privacy" target="_blank" className="underline hover:text-[var(--foreground)]">
                {t.legal.privacy}
              </a>
              {t.legal.acceptSuffix}
            </span>
          </div>
          <button
            type="submit"
            disabled={pending || !accepted}
            className="btn btn-primary w-full mt-2 disabled:opacity-60"
          >
            {pending ? t.login.creating : t.login.register}
          </button>
        </form>
      )}

      {/* Login keeps the passive consent line; register has an explicit checkbox above. */}
      {mode === "login" && (
        <p className="text-xs text-[var(--muted)] mt-6">
          {t.legal.agreePrefix}{" "}
          <a href="/terms" target="_blank" className="underline hover:text-[var(--foreground)]">
            {t.legal.terms}
          </a>{" "}
          {t.legal.agreeAnd}{" "}
          <a href="/privacy" target="_blank" className="underline hover:text-[var(--foreground)]">
            {t.legal.privacy}
          </a>
          {t.legal.agreeSuffix}
        </p>
      )}

      <p className="text-xs text-[var(--muted)] mt-3">
        {t.login.apiHint}:{" "}
        <code className="kbd">
          {(process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com") + "/api"}
        </code>
      </p>
    </div>
  );
}

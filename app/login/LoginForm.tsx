"use client";

import { useActionState, useState } from "react";
import { loginAction, type AuthState } from "./actions";
import { RegisterWizard } from "./RegisterWizard";
import { EyeToggle } from "@/components/EyeToggle";
import { useT } from "@/components/LocaleProvider";
import type { Sector } from "@/lib/api-types";

// Seeded demo accounts (all password `password`) for one-tap testing.
const DEMO_ACCOUNTS = [
  { email: "uzv1@fermachi.test", label: "Üzv 1" },
  { email: "uzv2@fermachi.test", label: "Üzv 2" },
  { email: "uzv3@fermachi.test", label: "Üzv 3" },
  { email: "admin@fermachi.test", label: "Admin" },
] as const;

export function LoginForm({
  initialMode = "login",
  sectors,
}: {
  initialMode?: "login" | "register";
  sectors: Sector[];
}) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [showPw, setShowPw] = useState(false);
  const [state, run, pending] = useActionState<AuthState | null, FormData>(loginAction, null);

  // Registration is its own 3-step wizard (account → sectors → location).
  if (mode === "register") {
    return <RegisterWizard sectors={sectors} onSignIn={() => setMode("login")} />;
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight">{t.login.welcomeBack}</h2>
        <p className="text-sm text-[var(--muted)] mt-1">{t.login.welcomeBlurb}</p>
      </div>

      {/* Pill segmented switch, same voice as the mobile toggles. */}
      <div className="flex gap-1 p-1 rounded-full mb-6 bg-[#eef1ea]">
        <button
          type="button"
          onClick={() => setMode("login")}
          className="flex-1 text-sm font-semibold rounded-full py-2.5 transition-colors bg-white text-[var(--primary)] shadow-sm"
        >
          {t.login.signIn}
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className="flex-1 text-sm font-semibold rounded-full py-2.5 transition-colors text-[var(--muted)]"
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

      <form action={run} className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.login.email}</span>
          <input name="email" type="email" required className="input mt-1.5" placeholder="you@example.com" autoComplete="email" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.login.password}</span>
          <div className="relative mt-1.5">
            <input name="password" type={showPw ? "text" : "password"} required className="input pr-11" autoComplete="current-password" />
            <EyeToggle reveal={showPw} onToggle={() => setShowPw((v) => !v)} />
          </div>
        </label>
        <button type="submit" disabled={pending} className="btn btn-primary w-full mt-2 disabled:opacity-60">
          {pending ? t.login.signingIn : t.login.signIn}
        </button>
      </form>

      <div className="mt-5">
        <div className="mb-2 block text-sm font-semibold text-[var(--foreground)]">{t.login.demoTitle}</div>
        <div className="flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((d) => (
            <form key={d.email} action={run}>
              <input type="hidden" name="email" value={d.email} />
              <input type="hidden" name="password" value="password" />
              <button type="submit" disabled={pending} title={d.email} className="btn btn-outline btn-sm disabled:opacity-60">
                {d.label}
              </button>
            </form>
          ))}
        </div>
      </div>

      {/* By continuing you agree to the legal terms (register has an explicit checkbox). */}
      <p className="text-xs text-[var(--muted)] mt-6">
        {t.legal.agreePrefix}{" "}
        <a href="/terms" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.terms}</a>{" "}
        {t.legal.agreeAnd}{" "}
        <a href="/privacy" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.privacy}</a>
        {t.legal.agreeSuffix}
      </p>

    </div>
  );
}

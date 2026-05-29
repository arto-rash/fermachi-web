"use client";

import { useActionState, useState } from "react";
import { loginAction, registerAction, type AuthState } from "./actions";
import { useT } from "@/components/LocaleProvider";

export function LoginForm({ initialMode = "login" }: { initialMode?: "login" | "register" }) {
  const t = useT();
  const [mode, setMode] = useState<"login" | "register">(initialMode);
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
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">
          {mode === "login" ? t.login.welcomeBack : t.login.createTitle}
        </h2>
        <p className="text-sm text-[var(--muted)] mt-1">
          {mode === "login" ? t.login.welcomeBlurb : t.login.createBlurb}
        </p>
      </div>

      <div className="flex gap-1 p-1 border rounded-lg mb-6 bg-white">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`flex-1 text-sm font-medium rounded-md py-2 ${
            mode === "login" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)]"
          }`}
        >
          {t.login.signIn}
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`flex-1 text-sm font-medium rounded-md py-2 ${
            mode === "register" ? "bg-[var(--primary)] text-white" : "text-[var(--muted)]"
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
        <form action={loginRun} className="space-y-3">
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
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
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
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
      ) : (
        <form action={regRun} className="space-y-3">
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
              {t.login.iAmA}
            </span>
            <select name="role" defaultValue="farmer" className="input mt-1.5">
              <option value="farmer">{t.login.roleFarmer}</option>
              <option value="owner">{t.login.roleOwner}</option>
              <option value="operator">{t.login.roleOperator}</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
              {t.login.fullName}
            </span>
            <input name="name" required className="input mt-1.5" />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
              {t.login.email}
            </span>
            <input name="email" type="email" required className="input mt-1.5" autoComplete="email" />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
              {t.login.phone}
            </span>
            <input name="phone" type="tel" className="input mt-1.5" placeholder="+994 50 123 45 67" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.login.regionLabel}
              </span>
              <input name="region" className="input mt-1.5" placeholder={t.login.regionPlaceholder} />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.login.countryLabel}
              </span>
              <input name="country" maxLength={2} className="input mt-1.5" placeholder="az" />
            </label>
          </div>
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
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
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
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
          <button type="submit" disabled={pending} className="btn btn-primary w-full mt-2 disabled:opacity-60">
            {pending ? t.login.creating : t.login.register}
          </button>
        </form>
      )}

      <p className="text-xs text-[var(--muted)] mt-6">
        {t.login.apiHint}:{" "}
        <code className="kbd">
          {(process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://api.fermachi.com") + "/api"}
        </code>
      </p>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { loginAction, type AuthState } from "@/lib/auth-actions";
import { AuthReason } from "@/components/AuthReason";
import { EyeToggle } from "@/components/EyeToggle";
import { registerHref, type GuestReason } from "@/lib/guest";
import { useT } from "@/components/LocaleProvider";
import { PhoneField } from "@/components/PhoneField";

export function LoginForm({ next, reason }: { next?: string | null; reason?: GuestReason }) {
  const t = useT();
  const [showPw, setShowPw] = useState(false);
  const [phone, setPhone] = useState("");
  const [state, run, pending] = useActionState<AuthState | null, FormData>(loginAction, null);

  return (
    <div className="animate-rise rounded-[20px] border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-raised)] sm:p-6">
      <h2 className="mb-4 text-lg font-extrabold">{t.login.signIn}</h2>

      <AuthReason reason={reason} />

      {state && !state.ok && (
        <div className="mb-4 rounded-[10px] bg-[var(--danger-soft)] p-3 text-[13px] text-[var(--red)]">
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

      <form action={run} className="space-y-4">
        {/* PhoneField is controlled, so the E.164 rides along in a hidden input. */}
        <input type="hidden" name="phone" value={phone} />
        {/* Where to return after signing in (validated server-side). */}
        {next && <input type="hidden" name="next" value={next} />}
        <PhoneField label={t.login.phone} value={phone} onChangeE164={setPhone} />
        <label className="block">
          <span className="mb-1 block text-[13px] font-semibold">{t.login.password}</span>
          <div className="relative mt-1.5">
            <input
              name="password"
              type={showPw ? "text" : "password"}
              required
              placeholder="••••••••"
              className="input pr-11"
              autoComplete="current-password"
            />
            <EyeToggle reveal={showPw} onToggle={() => setShowPw((v) => !v)} />
          </div>
        </label>
        <button type="submit" disabled={pending} className="btn btn-primary w-full justify-center disabled:opacity-60">
          {pending ? t.login.signingIn : t.login.signIn}
        </button>
      </form>

      <div className="mt-2 flex justify-center">
        <Link href="/forgot-password" className="min-h-11 px-1.5 py-2.5 text-sm text-[var(--primary)]">
          {t.login.forgotPassword}
        </Link>
      </div>
      <div className="flex items-center justify-center gap-1 text-sm">
        <span className="text-[var(--muted)]">{t.login.newHere}</span>
        <Link href={registerHref(next, reason)} className="min-h-11 px-1.5 py-2.5 font-bold text-[var(--primary)]">
          {t.login.createAccount}
        </Link>
      </div>

      {/* By continuing you agree to the legal terms (register has an explicit checkbox). */}
      <p className="mt-3 text-center text-xs text-[var(--muted)]">
        {t.legal.agreePrefix}{" "}
        <a href="/terms" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.terms}</a>{" "}
        {t.legal.agreeAnd}{" "}
        <a href="/privacy" target="_blank" className="underline hover:text-[var(--foreground)]">{t.legal.privacy}</a>
        {t.legal.agreeSuffix}
      </p>
    </div>
  );
}

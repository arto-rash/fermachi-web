"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { EyeToggle } from "@/components/EyeToggle";
import { useT } from "@/components/LocaleProvider";
import { OtpInput, ResendTimer } from "@/components/OtpInput";
import { PhoneField } from "@/components/PhoneField";
import { requestOtpAction, resetPasswordAction, verifyOtpAction } from "@/lib/auth-actions";

/**
 * Forgotten password, over SMS. Three panes in one card: number, code, new
 * password.
 *
 * Note the number pane always advances, even for a number with no account: the
 * API answers the same either way so this screen cannot be used to find out who
 * is registered.
 */
export function ForgotPasswordForm() {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [pane, setPane] = useState<"phone" | "code" | "password">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [resendIn, setResendIn] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [codeError, setCodeError] = useState<string | null>(null);

  async function sendCode(): Promise<boolean> {
    setError(null);
    const res = await requestOtpAction(phone, "password_reset");
    if (!res.ok) {
      setError(res.message);
      return false;
    }
    if (res.resendIn != null) setResendIn(res.resendIn);
    return true;
  }

  function verifyCode(entered: string) {
    setCodeError(null);
    startTransition(async () => {
      const res = await verifyOtpAction(phone, entered, "password_reset");
      if (!res.ok || !res.token) {
        setCode("");
        setCodeError(res.ok ? t.login.otpInvalid : res.fieldErrors?.code?.join(", ") ?? res.message);
        return;
      }
      setToken(res.token);
      setPane("password");
    });
  }

  function submitPassword() {
    if (password.length < 8) return setError(t.login.needsNameEmailPass);
    if (password !== confirm) return setError(t.login.passMismatch);
    if (!token) return setPane("code");

    setError(null);
    startTransition(async () => {
      const res = await resetPasswordAction({
        phone,
        otp_token: token,
        password,
        password_confirmation: confirm,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      // Every session was just revoked server-side, so there is nothing to
      // resume: send them to sign in with the new password.
      router.replace("/login");
    });
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight">{t.login.resetTitle}</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">{t.login.resetIntro}</p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] p-3 text-sm text-[var(--red)]">{error}</div>
      )}

      {pane === "phone" && (
        <div className="space-y-3">
          <PhoneField label={t.login.phone} value={phone} onChangeE164={setPhone} />
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (!phone) return setError(t.login.needsBoth);
              startTransition(async () => {
                if (await sendCode()) setPane("code");
              });
            }}
            className="btn btn-primary mt-2 w-full disabled:opacity-60"
          >
            {t.wizard.next}
          </button>
        </div>
      )}

      {pane === "code" && (
        <div className="space-y-4">
          <p className="text-center text-sm text-[var(--muted)]">{t.login.otpSentTo(phone)}</p>
          <OtpInput value={code} onChange={setCode} error={codeError ?? undefined} onComplete={verifyCode} />
          <ResendTimer
            seconds={resendIn}
            onResend={() => {
              setCode("");
              setCodeError(null);
              startTransition(async () => {
                await sendCode();
              });
            }}
          />
        </div>
      )}

      {pane === "password" && (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.login.resetNewPassword}</span>
            <div className="relative mt-1.5">
              <input
                type={showPw ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                className="input pr-11"
              />
              <EyeToggle reveal={showPw} onToggle={() => setShowPw((v) => !v)} />
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold text-[var(--foreground)]">{t.login.confirmPassword}</span>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              className="input mt-1.5"
            />
          </label>
          <button type="button" onClick={submitPassword} disabled={pending} className="btn btn-primary mt-2 w-full disabled:opacity-60">
            {t.login.resetSubmit}
          </button>
        </div>
      )}
    </div>
  );
}

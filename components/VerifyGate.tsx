"use client";

import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { resendVerificationAction } from "./verify-actions";

// Shown in place of a transactional surface (order / sell) when the member has
// not confirmed their email yet. The server also blocks the action; this is the
// friendly client mirror, with a one-tap resend.
export function VerifyGate({ email }: { email: string }) {
  const t = useT();
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const resend = () =>
    start(async () => {
      const res = await resendVerificationAction();
      setMsg(res.ok ? t.verifyEmail.resendSent : t.verifyEmail.resendFailed);
    });

  return (
    <div className="card p-8 max-w-md mx-auto text-center">
      <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#fff7e6] text-[#7a5a12]">
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M4 4h16v16H4zM4 7l8 6 8-6" />
        </svg>
      </div>
      <h2 className="text-xl font-extrabold tracking-tight">{t.verifyEmail.gateTitle}</h2>
      <p className="mt-2 text-sm text-[var(--muted)]">{t.verifyEmail.gateBody}</p>
      <p className="mt-3 text-sm text-[var(--muted)]">
        {t.verifyEmail.sentTo} <span className="font-semibold text-[var(--foreground)]">{email}</span>
      </p>
      <button
        type="button"
        onClick={resend}
        disabled={pending}
        className="btn btn-primary w-full mt-6 disabled:opacity-60"
      >
        {t.verifyEmail.resend}
      </button>
      {msg && <p className="mt-3 text-sm text-[var(--primary)]">{msg}</p>}
    </div>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";

/**
 * The 6-digit code from the confirmation SMS.
 *
 * One real input behind a row of boxes: the boxes are just painted from the
 * value, which keeps browser autofill working. `autocomplete="one-time-code"`
 * lets Safari and Chrome offer the code straight from the message, so most
 * members never type it. Six separate inputs would break that.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  onComplete,
  autoFocus = true,
}: {
  value: string;
  onChange: (v: string) => void;
  length?: number;
  error?: string;
  /** Fired once the last digit lands, so the member need not press Confirm. */
  onComplete?: (code: string) => void;
  autoFocus?: boolean;
}) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (value.length === length) onComplete?.(value);
    // onComplete is intentionally out of the deps: it is usually an inline
    // closure, and re-firing on every parent render would submit twice.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, length]);

  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  return (
    <div>
      <div className="relative">
        <div className="flex justify-center gap-2" onClick={() => inputRef.current?.focus()}>
          {digits.map((d, i) => {
            // Highlight the box the next digit will land in.
            const active = focused && (i === value.length || (i === length - 1 && value.length === length));
            return (
              <div
                key={i}
                className={`flex h-14 w-11 items-center justify-center rounded-lg border bg-[var(--card)] text-xl font-extrabold ${
                  error
                    ? "border-[var(--danger)]"
                    : active
                      ? "border-2 border-[var(--primary)]"
                      : "border-[var(--border)]"
                }`}
              >
                {d}
              </div>
            );
          })}
        </div>
        {/* Invisible but focusable and on top: a hidden input gets no autofill. */}
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={length}
          aria-label={t.login.otpTitle}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      {error && <p className="mt-1.5 text-center text-xs text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/**
 * "New code in 42 s" / "Send the code again". The countdown is the client
 * mirroring a limit the API enforces anyway; it exists so a member does not
 * spend attempts finding out.
 */
export function ResendTimer({ seconds, onResend }: { seconds: number; onResend: () => void }) {
  const t = useT();
  const [left, setLeft] = useState(seconds);
  const [seeded, setSeeded] = useState(seconds);

  // Re-seed from a fresh `resend_in`, adjusting state during render rather than
  // in an effect (the latter cascades a render and the lint rejects it).
  if (seeded !== seconds) {
    setSeeded(seconds);
    setLeft(seconds);
  }

  useEffect(() => {
    if (left <= 0) return;
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(id);
  }, [left]);

  if (left > 0) {
    return <p className="text-center text-sm text-[var(--muted)]">{t.login.otpResendIn(left)}</p>;
  }

  return (
    <button
      type="button"
      // Restart the countdown here, not on the reply: a resend usually answers
      // the same `resend_in`, and an unchanged prop would leave Resend live.
      onClick={() => {
        setLeft(seconds);
        onResend();
      }}
      className="w-full text-center text-sm font-bold text-[var(--primary)] hover:underline"
    >
      {t.login.otpResend}
    </button>
  );
}

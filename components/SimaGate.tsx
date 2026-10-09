"use client";

import { useState, useTransition } from "react";
import { useT } from "./LocaleProvider";
import { confirmSimaAction, startSimaAction } from "@/app/_auctions/actions";

/**
 * The identity step in front of bidding. Signing up and browsing run on a
 * phone number; a bid commits real money on a machine, so the auction asks
 * for SIMA, Azerbaijan's mobile e-signature.
 *
 * Two steps because the confirmation happens in the member's SIMA app: we
 * open a challenge, show the code they should see there, and collect the
 * signed result when they come back.
 */
export function SimaGate({ onVerified }: { onVerified?: () => void }) {
  const t = useT();
  const [challenge, setChallenge] = useState<{ reference: string; code: string | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function begin() {
    setError(null);
    start(async () => {
      const r = await startSimaAction();
      if (!r.ok) {
        setError(r.message);
        return;
      }
      if (r.data.verified) {
        onVerified?.();
        return;
      }
      setChallenge({ reference: r.data.reference, code: r.data.code });
    });
  }

  function confirm() {
    if (!challenge) return;
    setError(null);
    start(async () => {
      const r = await confirmSimaAction(challenge.reference);
      if (!r.ok) {
        setError(r.message || t.auction.simaFailed);
        return;
      }
      setChallenge(null);
      onVerified?.();
    });
  }

  return (
    <div className="rounded-xl border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[var(--amber-soft)] p-4 space-y-2.5">
      <div className="text-sm font-semibold text-[var(--amber)]">{t.auction.simaTitle}</div>
      <p className="text-xs text-[var(--amber)]">{t.auction.simaWhy}</p>

      {challenge ? (
        <div className="space-y-2">
          <div className="text-sm font-medium">{t.auction.simaWaiting}</div>
          {challenge.code && (
            <div className="text-lg font-bold tabular-nums tracking-widest">
              {t.auction.simaCode(challenge.code)}
            </div>
          )}
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className="btn btn-primary btn-sm w-full justify-center disabled:opacity-50"
          >
            {pending ? t.common.loading : t.auction.simaConfirm}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={begin}
          disabled={pending}
          className="btn btn-primary btn-sm w-full justify-center disabled:opacity-50"
        >
          {pending ? t.common.loading : t.auction.simaStart}
        </button>
      )}

      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
    </div>
  );
}

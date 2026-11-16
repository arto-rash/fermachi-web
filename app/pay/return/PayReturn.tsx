"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { confirmPaymentAction } from "@/app/bookings/[id]/actions";

type Phase = "checking" | "funded" | "pending" | "cancelled" | "declined";

export function PayReturn() {
  const t = useT();
  const sp = useSearchParams();
  const paymentId = Number(sp.get("payment"));
  const outcome = sp.get("outcome") ?? "paid";

  const initial: Phase = outcome === "cancelled" ? "cancelled" : outcome === "declined" ? "declined" : "checking";
  const [phase, setPhase] = useState<Phase>(initial);
  const [bookingId, setBookingId] = useState<number | null>(null);
  // Köməkçi Pro has no booking: its return goes back to Köməkçi. Read from
  // the URL on every render (not frozen into state before it is known).
  const [proPaid, setProPaid] = useState(false);
  const pro = sp.get("for") === "ai" || proPaid;

  useEffect(() => {
    // Confirming is idempotent, so running this twice (React's dev double
    // effect) is harmless; skipping the second run left the page stuck.
    if (initial !== "checking" || !paymentId) return;
    let cancelled = false;

    (async () => {
      // Poll a few times — the webhook may still be settling escrow. Confirm runs
      // in the buyer's session, so it works for a web buyer; a phone buyer's
      // external browser isn't authed, so this falls through to "pending".
      for (let i = 0; i < 6 && !cancelled; i++) {
        const r = await confirmPaymentAction(paymentId);
        if (cancelled) return;
        if (r.ok) {
          setBookingId(r.bookingId);
          if (r.purpose === "ai_subscription") setProPaid(true);
          if (r.status === "held" || r.status === "completed") return setPhase("funded");
          if (r.status === "failed") return setPhase("declined");
        }
        await new Promise((res) => setTimeout(res, 1500));
      }
      if (!cancelled) setPhase("pending");
    })();

    return () => {
      cancelled = true;
    };
  }, [initial, paymentId]);

  const pr = t.payReturn;
  const copy: Record<Phase, { title: string; hint: string; tone: "ok" | "wait" | "bad" }> = {
    checking: { title: pr.checking, hint: pr.checkingHint, tone: "wait" },
    funded: pro ? { title: t.agent.proActive, hint: t.agent.proActiveHint, tone: "ok" } : { title: pr.funded, hint: pr.fundedHint, tone: "ok" },
    pending: { title: pr.pending, hint: pr.pendingHint, tone: "wait" },
    cancelled: { title: pr.cancelled, hint: pr.cancelledHint, tone: "bad" },
    declined: { title: pr.declined, hint: pr.declinedHint, tone: "bad" },
  };
  const { title, hint, tone } = copy[phase];
  const color = tone === "ok" ? "var(--primary)" : tone === "bad" ? "var(--danger)" : "var(--muted)";

  return (
    <div className="card w-full max-w-md p-8 text-center">
      <div
        className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full"
        style={{ background: "color-mix(in srgb, " + color + " 14%, transparent)", color }}
      >
        {phase === "checking" ? (
          <span className="h-6 w-6 animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : phase === "funded" ? (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 8v5M12 16.5v.01M10.3 3.9 2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg>
        )}
      </div>
      <h1 className="text-xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-sm text-[var(--muted)]">{hint}</p>
      <div className="mt-6">
        <Link
          href={pro ? "/ai" : bookingId ? `/bookings/${bookingId}` : "/bookings"}
          className="btn btn-primary inline-flex"
        >
          {pro ? t.agent.backToAssistant : pr.backToBooking}
        </Link>
      </div>
    </div>
  );
}

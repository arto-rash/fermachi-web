"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { fmtAmount } from "@/lib/format";
import type { AiPlan } from "@/lib/api-types";
import { startTrialAction, subscribeProAction } from "./actions";

/**
 * Before Köməkçi answers: the free week (once, no card) or, after it, Pro.
 * Pro's first month shows the discount: the full price struck through.
 */
export function PlanGate({ plan }: { plan: AiPlan }) {
  const t = useT();
  const a = t.agent;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const trial = plan.can_start_trial;
  const discounted = plan.next_price < plan.price;

  const go = () =>
    start(async () => {
      setError(null);
      if (trial) {
        const r = await startTrialAction();
        if (!r.ok) return setError(r.message);
        router.refresh();
        return;
      }
      const r = await subscribeProAction();
      if (!r.ok) return setError(r.message);
      if (r.checkoutUrl) window.location.href = r.checkoutUrl;
      else router.refresh();
    });

  return (
    <div className="-mx-4 flex flex-col bg-[var(--background)] min-[600px]:mx-0 lg:items-center lg:justify-center lg:py-10">
      <div className="w-full lg:max-w-md lg:overflow-hidden lg:rounded-[24px] lg:border lg:border-[var(--border)]">
        <div className="bg-[var(--primary)] px-5 pb-7 pt-8 text-[var(--primary-foreground)]">
          <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[var(--accent)] text-[var(--on-accent)]">
            <Icon name="sparkles" filled size={26} />
          </span>
          <h1 className="display mt-4 text-[28px] text-balance">{trial ? a.trialTitle : a.proTitle}</h1>
          <p className="mt-2 text-[15px] opacity-90">{trial ? a.trialBody : plan.access === "trial" ? a.proBodyTrial : a.proBody}</p>
        </div>

        <div className="flex flex-col gap-4 bg-[var(--background)] px-5 py-6">
          <ul className="flex flex-col gap-3">
            {a.proFeatures.map((f) => (
              <li key={f} className="flex items-center gap-3 text-[15px]">
                <Icon name="checkCircle" size={20} className="shrink-0 text-[var(--green)]" />
                {f}
              </li>
            ))}
          </ul>

          {!trial && (
            <div className="relative rounded-[18px] border-2 border-[var(--primary)] bg-[var(--card)] p-4">
              {discounted && (
                <span className="absolute -top-3 right-4 rounded-full bg-[var(--accent)] px-2.5 py-1 text-xs font-extrabold text-[var(--on-accent)]">
                  {a.discount}
                </span>
              )}
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-base font-bold">{discounted ? a.firstMonth : a.proTitle}</span>
                <span className="flex items-baseline gap-2 whitespace-nowrap">
                  {discounted && (
                    <s className="text-lg font-semibold text-[var(--muted)]" aria-label={`${fmtAmount(plan.price)} ₼`}>
                      {fmtAmount(plan.price)} ₼
                    </s>
                  )}
                  <span className="display text-[28px]">{fmtAmount(plan.next_price)} ₼</span>
                  <span className="text-sm text-[var(--muted)]">{a.perMonth}</span>
                </span>
              </div>
              <p className="mt-1.5 text-[13px] text-[var(--muted)]">
                {discounted ? `${a.thenMonthly(fmtAmount(plan.price))}. ` : ""}
                {a.renewNote}
              </p>
            </div>
          )}

          {error && <p className="rounded-[12px] bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">{error}</p>}

          <button type="button" onClick={go} disabled={pending} className="btn btn-primary h-14 w-full text-base disabled:opacity-60">
            {pending ? <span className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent" /> : trial ? a.trialCta : a.payCard}
          </button>
          {!trial && (
            <p className="text-center text-xs text-[var(--muted)]">
              <Icon name="lock" size={13} className="mr-1 inline-block -translate-y-px align-middle" />
              {a.secure}
            </p>
          )}
          <p className="text-center text-[13px] text-[var(--muted)]">{a.orderFree}</p>
        </div>
      </div>
    </div>
  );
}

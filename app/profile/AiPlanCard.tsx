"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon } from "@/components/ui";
import { fmtDate } from "@/lib/format";
import type { AiPlan } from "@/lib/api-types";
import { resumeRenewalAction, stopRenewalAction } from "@/app/ai/actions";

/** Köməkçi Pro on the profile: what is active until when, the card, renewal on or off. */
export function AiPlanCard({ plan }: { plan: AiPlan }) {
  const t = useT();
  const a = t.agent;
  const { locale } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const sub = plan.subscription;
  const until = fmtDate(plan.until, locale);

  const line =
    plan.access === "trial"
      ? a.planTrial(until)
      : plan.access === "pro"
        ? sub?.status === "past_due"
          ? a.planPastDue
          : sub?.renews
            ? a.planActive(fmtDate(sub.period_end, locale))
            : a.planCanceled(until)
        : a.planNone;

  const act = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.message ?? null);
      router.refresh();
    });

  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[var(--primary)] text-[var(--accent)]">
          <Icon name="sparkles" filled size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-bold">{a.planTitle}</div>
          <div className={`text-sm ${sub?.status === "past_due" ? "text-[var(--danger)]" : "text-[var(--muted)]"}`}>{line}</div>
          {plan.access === "pro" && sub?.card && <div className="text-xs text-[var(--muted)]">{sub.card}</div>}
        </div>
      </div>
      {error && <p className="mt-3 text-sm text-[var(--danger)]">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {plan.access !== "pro" && (
          <Link href={plan.access === "trial" ? "/ai?pro=1" : "/ai"} className="btn btn-primary btn-sm">
            {plan.can_start_trial ? a.trialCta : a.planGetPro}
          </Link>
        )}
        {plan.access === "pro" && sub?.renews && (
          <button type="button" disabled={pending} onClick={() => act(stopRenewalAction)} className="btn btn-outline btn-sm disabled:opacity-50">
            {a.planStop}
          </button>
        )}
        {plan.access === "pro" && sub?.status === "canceled" && (
          <button type="button" disabled={pending} onClick={() => act(resumeRenewalAction)} className="btn btn-outline btn-sm disabled:opacity-50">
            {a.planResume}
          </button>
        )}
      </div>
    </Card>
  );
}

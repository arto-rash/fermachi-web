"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { startAction, completeAction } from "@/app/owner/bookings/actions";
import { tStatus } from "@/lib/i18n";
import type { Booking } from "@/lib/api-types";

export function JobActions({ booking }: { booking: Booking }) {
  const router = useRouter();
  const t = useT();
  const [pending, start] = useTransition();
  const [final, setFinal] = useState<string>(String(booking.quoted_price ?? ""));
  const [hectares, setHectares] = useState<string>(String(booking.estimated_hectares ?? ""));

  function refresh() {
    router.refresh();
  }

  function onStart() {
    start(async () => {
      const r = await startAction(booking.id);
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  function onComplete() {
    const num = Number(final);
    if (!num || num <= 0) {
      alert(t.operator.job.enterFinal);
      return;
    }
    start(async () => {
      const r = await completeAction(booking.id, {
        final_price: num,
        actual_hectares: hectares ? Number(hectares) : null,
      });
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  return (
    <Card>
      <CardHeader title={t.operator.job.jobActions} />
      <div className="p-5 space-y-3">
        {booking.status === "accepted" && (
          <button
            onClick={onStart}
            disabled={pending}
            className="btn btn-primary w-full disabled:opacity-50"
          >
            {pending ? t.operator.job.starting : t.operator.job.markStarted}
          </button>
        )}
        {booking.status === "in_progress" && (
          <>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.operator.job.finalPrice}
              </span>
              <input
                type="number"
                step="0.01"
                min={0}
                value={final}
                onChange={(e) => setFinal(e.target.value)}
                className="input mt-1.5"
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.operator.job.actualHectares}
              </span>
              <input
                type="number"
                step="0.1"
                min={0}
                value={hectares}
                onChange={(e) => setHectares(e.target.value)}
                className="input mt-1.5"
              />
            </label>
            <button
              onClick={onComplete}
              disabled={pending}
              className="btn btn-primary w-full disabled:opacity-50"
            >
              {pending ? t.operator.job.submitting : t.operator.job.markComplete}
            </button>
          </>
        )}
        {!["accepted", "in_progress"].includes(booking.status) && (
          <div className="text-sm text-[var(--muted)] text-center">
            {t.operator.job.noActionsFor} <span className="font-medium">{tStatus(t, booking.status)}</span>
          </div>
        )}
      </div>
    </Card>
  );
}

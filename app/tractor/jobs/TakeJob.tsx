"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import type { Booking } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { takeJobAction } from "../actions";

/**
 * First come, first served: "Qəbul et" on a job my tractor can take, else
 * why not, and (when the reason is distance or the work) WhatsApp to ask us.
 */
export function TakeJob({
  job,
  whatsapp,
  big = false,
  compact = false,
}: {
  job: Booking;
  whatsapp?: string | null;
  big?: boolean;
  /** In a list: the WhatsApp ask as one small muted link, no number. */
  compact?: boolean;
}) {
  const t = useT();
  const z = t.simple;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (job.can_take) {
    return (
      <div className={big ? "flex-1" : undefined}>
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setError(null);
            start(async () => {
              const r = await takeJobAction(job.id);
              if (!r.ok) {
                setError(r.message);
                router.refresh();
                return;
              }
              router.push(`/bookings/${job.id}`);
            });
          }}
          className={`btn btn-primary disabled:opacity-60 ${big ? "w-full justify-center" : "btn-sm"}`}
        >
          {z.takeJob}
        </button>
        {error && <p className="mt-1.5 text-[13px] text-[var(--danger)]">{error}</p>}
      </div>
    );
  }

  const reason = job.cannot_take_reason;
  const text =
    reason === "too_far"
      ? job.distance_km != null && job.reach_km != null
        ? z.tooFar(trimNum(job.distance_km), trimNum(job.reach_km))
        : z.outOfReach
      : reason === "work_not_done"
        ? z.workNotDone
        : reason === "no_tractor"
          ? z.noTractorYet
          : reason === "not_approved"
            ? z.awaitingApproval
            : reason === "tractor_pending"
              ? t.tractorCheck.takeReason
              : null;
  // Waiting on our check: nothing to ask us on WhatsApp.
  const ask = reason !== "not_approved" && reason !== "tractor_pending";
  if (!text) return null;
  const digits = (whatsapp ?? "").replace(/[^\d]/g, "");
  return (
    <div className={`space-y-1 text-[13px] ${big ? "w-full" : ""}`}>
      {reason === "no_tractor" ? (
        <Link href="/equipment?new=1" className="font-semibold text-[var(--primary)]">
          {text}
        </Link>
      ) : (
        <p className="text-[var(--muted)]">{text}</p>
      )}
      {ask && digits && compact && (
        <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--muted)] hover:text-[var(--primary)]">
          <Icon name="whatsapp" size={14} />
          {z.askWhatsAppShort}
        </a>
      )}
      {ask && digits && !compact && (
        <a href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[var(--primary)]">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[var(--whatsapp)] text-white">
            <Icon name="whatsapp" size={15} />
          </span>
          <span>
            {z.askWhatsApp}: <span className="whitespace-nowrap">{whatsapp}</span>
          </span>
        </a>
      )}
    </div>
  );
}

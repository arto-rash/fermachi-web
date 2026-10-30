import Link from "next/link";
import { Avatar, Icon, type IconName } from "@/components/ui";
import { fmtMoney } from "@/lib/format";
import { type Dict, type Locale, tService } from "@/lib/i18n";
import { shortRange, trimNum } from "@/lib/tractor";
import type { Booking } from "@/lib/api-types";

export type JobHint = { label: string; mine: boolean; icon: IconName } | null;

/**
 * A tractor job's next step from my side (cards.dart _tractorHint):
 * `mine` = it's my move (the job floats to "Sənin növbən"), else waiting.
 */
export function jobHint(b: Booking, t: Dict): JobHint {
  const j = t.tractorJob;
  const s = t.simple;
  const role = b.my_role;
  switch (b.stage) {
    case "open":
      // First come, first served: the farmer waits for a tractor owner to take it.
      return role === "customer" ? { label: s.waitingOwner, mine: false, icon: "hourglass" } : null;
    case "needs_operator":
      return role === "provider"
        ? { label: s.pickDriver, mine: true, icon: "person" }
        : { label: j.hintWaitOperator, mine: false, icon: "hourglass" };
    case "awaiting_funding":
      return role === "customer" ? { label: s.payNow, mine: true, icon: "card" } : { label: s.waitFarmerPay, mine: false, icon: "hourglass" };
    case "awaiting_bank":
      // A bank transfer to us: an admin confirms it, then the job is ready.
      return role === "customer"
        ? { label: t.tractorPay.checking, mine: false, icon: "hourglass" }
        : { label: t.tractorPay.checkingOwner, mine: false, icon: "hourglass" };
    case "ready":
      // Cash: nothing was paid yet; the farmer pays the owner after the work.
      if (role === "customer" && b.payment_method === "cash") return { label: t.tractorPay.method(t.tractorPay.cashLower), mine: false, icon: "cash" };
      return role === "customer"
        ? { label: s.paidWaitWork, mine: false, icon: "sync" }
        : { label: s.startOnDay, mine: true, icon: "tractor" };
    case "in_progress":
      return role === "customer"
        ? { label: s.workGoing, mine: false, icon: "sync" }
        : { label: s.finishWhenDone, mine: true, icon: "checkDone" };
    case "awaiting_confirmation":
      return role === "customer"
        ? { label: s.yourTurnConfirm, mine: true, icon: "checkDone" }
        : { label: s.waitFarmerConfirm, mine: false, icon: "hourglass" };
    case "completed":
      return b.has_my_review ? null : { label: s.rateIt, mine: true, icon: "star" };
  }
  return null;
}

/** Most urgent first: money and confirmations, then the rest, ratings last. */
export function jobRank(b: Booking, t: Dict): number {
  const h = jobHint(b, t);
  if (!h) return 9;
  if (!h.mine) return 5;
  return b.stage === "completed" ? 4 : b.stage === "open" ? 2 : 1;
}

export const ACTIVE_STAGES = ["open", "needs_operator", "awaiting_funding", "awaiting_bank", "ready", "in_progress", "awaiting_confirmation"];

/** One tractor job: the work, where and when, the other person, the next step. */
export function JobCard({ b, t, locale, photo }: { b: Booking; t: Dict; locale: Locale; photo: string }) {
  const hint = jobHint(b, t);
  // The other side: a farmer sees the owner, an owner or driver the farmer.
  const other = b.my_role === "customer" ? b.provider : b.customer;
  const price = b.final_price ?? b.agreed_price ?? b.offered_total;
  const when = b.start_date ? shortRange(b.start_date, b.end_date ?? b.start_date, locale) : shortRange(b.window_start, b.window_end, locale);
  return (
    <Link href={`/bookings/${b.id}`} className="card card-hover block p-3">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photo} alt="" className="h-14 w-14 shrink-0 rounded-[14px] object-cover" />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate text-[15px] font-extrabold">
              {tService(t, b.category?.slug, b.category?.name)}, {trimNum(b.estimated_hectares)} ha
            </span>
            {price != null && <span className="shrink-0 text-sm font-extrabold">{fmtMoney(price, b.currency, locale)}</span>}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] text-[var(--muted)]">
            {other && b.my_role !== "customer" ? (
              <>
                <Avatar name={other.name} src={other.avatar_url} size={18} />
                <span className="truncate">{other.name}</span>
                <span aria-hidden>·</span>
              </>
            ) : b.provider && b.my_role === "customer" ? (
              <>
                <span className="truncate">{b.provider.name}</span>
                <span aria-hidden>·</span>
              </>
            ) : null}
            <span className="shrink-0">{[b.farm?.region_label ?? b.location?.region_label, when].filter(Boolean).join(" · ")}</span>
          </div>
        </div>
      </div>
      {hint && (
        <div
          className={`mt-2.5 flex items-center gap-1.5 rounded-[10px] px-2.5 py-[7px] text-[13px] font-bold ${
            hint.mine ? "bg-[var(--amber-soft)] text-[var(--amber)]" : "bg-[var(--blue-soft)] text-[var(--blue)]"
          }`}
        >
          <Icon name={hint.icon} size={15} />
          {hint.label}
        </div>
      )}
    </Link>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon, InfoRow, type IconName } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { fmtDate, fmtMoney } from "@/lib/format";
import type { BankDetails as Bank, Booking } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { startAction, withdrawAction } from "../actions";
import { confirmDoneAction, reviewBookingAction } from "./actions";
import { Panels, type Panel } from "./BookingDetailView";

/**
 * What each side does next on a tractor job (tractor_job_actions.dart): the
 * farmer pays once the operator is set and confirms the work; the owner or
 * operator starts on the first work day and marks it done with the hectares
 * worked; the bill is the actual area, capped at what was paid.
 * `part="main"`: the one next step (for the card at the top);
 * `part="more"`: calling the farmer, cancelling, backing out (at the foot).
 */
export function TractorJobActions({
  job: b,
  meId,
  part = "main",
  bank = null,
}: {
  job: Booking;
  meId: number;
  part?: "main" | "more";
  /** Our account for a bank transfer (the farmer's pay sheet). */
  bank?: Bank | null;
}) {
  const t = useT();
  const j = t.tractorJob;
  const B = t.booking;
  const { locale } = useLocale();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [confirm, setConfirm] = useState<"done" | "withdraw" | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [now] = useState(() => Date.now());

  const role = b.my_role;
  const stage = b.stage ?? "";
  const works = role === "provider" || role === "operator";
  const canStart = !b.startable_at || Date.parse(b.startable_at) <= now;

  function run(f: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) {
    setError(null);
    start(async () => {
      const r = await f();
      if (!r.ok) return setError(r.message ?? null);
      setPanel(null);
      setConfirm(null);
      after?.();
      router.refresh();
    });
  }

  const btn = (label: string, icon: IconName, onClick: () => void, style: "primary" | "outline" | "danger" = "primary", disabled = false) => (
    <button
      type="button"
      disabled={pending || disabled}
      onClick={onClick}
      // E · Tarla: a destructive step reads as an outline pill in rust; the
      // confirm sheet keeps the red fill.
      className={`btn btn-${style === "danger" ? "outline" : style} w-full justify-center disabled:opacity-50`}
      style={style === "danger" ? { color: "var(--amber)" } : undefined}
    >
      <Icon name={icon} size={18} />
      {label}
    </button>
  );

  const items: React.ReactNode[] = [];
  const more: React.ReactNode[] = [];
  if (stage === "awaiting_confirmation" || stage === "completed") items.push(<Settlement key="bill" job={b} />);
  // A late cancel: the escrow went back, the fee is paid on its own.
  if (stage === "cancelled" && (b.cancellation_fee ?? 0) > 0) {
    items.push(
      <Card key="fee" className="p-4">
        <InfoRow icon="alert" label={B.cancellationFee} value={fmtMoney(b.cancellation_fee, b.currency, locale)} />
      </Card>,
    );
    if (role === "customer" && !b.is_paid) items.push(<div key="payFee">{btn(B.payCancellationFee, "card", () => setPanel("pay"))}</div>);
  }
  if (role === "customer" && stage === "awaiting_funding")
    items.push(<div key="pay">{btn(`${t.tractorPay.pay} ${fmtMoney(b.total_due ?? b.agreed_price, b.currency, locale)}`, "card", () => setPanel("pay"))}</div>);
  if (role === "customer" && stage === "awaiting_confirmation")
    items.push(<div key="confirm">{btn(t.simple.confirmWork, "checkDone", () => setConfirm("done"))}</div>);
  if (works && stage === "ready")
    items.push(
      <div key="start" className="space-y-1">
        {btn(B.startJob, "play", () => run(() => startAction(b.id)), "primary", !canStart)}
        {!canStart && <p className="text-sm text-[var(--muted)]">{j.canStartOn(fmtDate(b.start_date))}</p>}
      </div>,
    );
  // On the work days, whoever works it can reach the farmer.
  if (works && ["ready", "in_progress"].includes(stage) && b.customer?.phone)
    more.push(
      <a key="call" href={`tel:${b.customer.phone.replace(/[^0-9+]/g, "")}`} className="btn btn-outline w-full justify-center">
        <Icon name="call" size={18} />
        {j.callFarmer}
      </a>,
    );
  if (works && stage === "in_progress") items.push(<div key="done">{btn(t.simple.finished, "checkDone", () => setPanel("complete"))}</div>);
  // Waiting for the farmer's confirmation: the next-step line says so.
  // Everyone to rate, in one sheet.
  const toRate = stage === "completed" ? (b.review_targets ?? []).filter((r) => !r.reviewed) : [];
  if (toRate.length > 0) items.push(<div key="review">{btn(t.simple.rateIt, "star", () => setReviewing(true))}</div>);
  if (role === "customer" && ["open", "needs_operator", "awaiting_funding", "awaiting_bank", "ready"].includes(stage))
    more.push(<div key="cancel">{btn(B.cancel, "closeCircle", () => setPanel("cancel"), "danger")}</div>);
  if (role === "provider" && ["needs_operator", "awaiting_funding", "awaiting_bank", "ready"].includes(stage))
    more.push(<div key="withdraw">{btn(j.withdrawJob, "logout", () => setConfirm("withdraw"), "outline")}</div>);

  const shown = part === "main" ? items : more;
  if (shown.length === 0) return null;
  return (
    <div className="space-y-2">
      {shown}
      {error && !panel && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <Panels panel={panel} booking={b} meId={meId} pending={pending} error={error} onClose={() => setPanel(null)} run={run} bank={bank} />
      {reviewing && <ReviewSheet job={b} targets={toRate} onClose={() => setReviewing(false)} />}
      <Sheet
        open={confirm != null}
        onClose={() => setConfirm(null)}
        title={confirm === "withdraw" ? j.withdrawJob : t.simple.confirmWork}
      >
        <p className="mb-4 text-sm text-[var(--muted)]">{confirm === "withdraw" ? j.withdrawJobHint : t.simple.confirmWorkBody}</p>
        {error && <p className="mb-3 text-sm text-[var(--danger)]">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => setConfirm(null)} className="btn btn-outline flex-1 justify-center">
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => (confirm === "withdraw" ? withdrawAction(b.id) : confirmDoneAction(b.id)))}
            className={`btn flex-1 justify-center disabled:opacity-50 ${confirm === "withdraw" ? "btn-danger" : "btn-primary"}`}
          >
            {confirm === "withdraw" ? j.withdrawJob : t.simple.confirmWork}
          </button>
        </div>
      </Sheet>
    </div>
  );
}

/** The bill: hectares worked (capped at paid), the amount, any refund, and what each side gets. */
function Settlement({ job: b }: { job: Booking }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const ha = t.common.hectares;
  const billedHa = b.billed_hectares ?? b.estimated_hectares ?? 0;
  const bill = b.final_price ?? Math.round(billedHa * (b.price_per_ha ?? 0) * 100) / 100;
  const refund = b.stage === "completed" ? (b.refunded_amount ?? 0) : Math.round(((b.agreed_price ?? 0) - bill) * 100) / 100;
  const over = (b.actual_hectares ?? 0) > (b.estimated_hectares ?? 0);
  return (
    <Card className="p-4">
      <div className="mb-1 font-bold">{j.settlement}</div>
      <InfoRow icon="resize" label={j.worked} value={`${trimNum(b.actual_hectares ?? billedHa)} ${ha}${over ? ` (${trimNum(billedHa)})` : ""}`} />
      {/* The driver sees their own pay, not the farmer's bill. */}
      {b.my_role !== "operator" && <InfoRow icon="receipt" label={j.bill} value={fmtMoney(bill, b.currency, locale)} />}
      {/* The refund is the farmer's. */}
      {refund > 0.009 && b.my_role === "customer" && (
        <InfoRow icon="swap" label={b.stage === "completed" ? j.refunded : j.refundBack} value={fmtMoney(refund, b.currency, locale)} />
      )}
      {b.my_role === "provider" && b.owner_net != null && <InfoRow icon="cash" label={j.ownerNet} value={fmtMoney(b.owner_net, b.currency, locale)} />}
      {b.my_role === "operator" && b.operator_pay != null && <InfoRow icon="cash" label={j.yourPay} value={fmtMoney(b.operator_pay, b.currency, locale)} />}
      {over && <p className="pt-1 text-sm text-[var(--muted)]">{j.capHint}</p>}
    </Card>
  );
}

/** Rate everyone on the job at once: the owner and, when someone else drove, the driver. */
function ReviewSheet({ job: b, targets, onClose }: { job: Booking; targets: { id: number; name: string; role: string }[]; onClose: () => void }) {
  const t = useT();
  const z = t.simple;
  const router = useRouter();
  const [stars, setStars] = useState<Record<number, number>>({});
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ready = targets.every((r) => (stars[r.id] ?? 0) > 0);
  const roleName = (r: string) => (r === "operator" ? z.roleDriver : r === "owner" ? z.roleOwner : z.roleFarmer);

  function send() {
    if (!ready) return;
    setError(null);
    start(async () => {
      for (const r of targets) {
        const res = await reviewBookingAction(b.id, { rating: stars[r.id], comment: comment.trim() || undefined, reviewee_id: r.id });
        if (!res.ok) return setError(res.message ?? null);
      }
      onClose();
      router.refresh();
    });
  }

  return (
    <Sheet open onClose={onClose} title={z.rateTitle}>
      <div className="space-y-4">
        {targets.map((r) => (
          <div key={r.id}>
            <div className="text-[15px] font-bold">
              {r.name} <span className="font-semibold text-[var(--muted)]">· {roleName(r.role)}</span>
            </div>
            <div className="mt-1 flex gap-1.5">
              {[1, 2, 3, 4, 5].map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${r.name}: ${i}`}
                  onClick={() => setStars((s) => ({ ...s, [r.id]: i }))}
                  className="p-0.5 text-[var(--star)]"
                >
                  <Icon name="star" filled={i <= (stars[r.id] ?? 0)} size={34} />
                </button>
              ))}
            </div>
          </div>
        ))}
        <label className="block">
          <span className="text-[13px] font-semibold">{t.booking.comment}</span>
          <textarea className="input mt-1.5" rows={2} placeholder={t.common.optional} value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        <button type="button" disabled={pending || !ready} onClick={send} className="btn btn-primary w-full justify-center disabled:opacity-50">
          {t.booking.submitReview}
        </button>
      </div>
    </Sheet>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon, InfoRow, type IconName } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { fmtDate, fmtMoney } from "@/lib/format";
import type { Booking } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { startAction, withdrawAction } from "../actions";
import { confirmDoneAction } from "./actions";
import { Panels, type Panel } from "./BookingDetailView";

/**
 * What each side does next on a tractor job (tractor_job_actions.dart): the
 * farmer pays once the operator is set and confirms the work; the owner or
 * operator starts on the first work day and marks it done with the hectares
 * worked; the bill is the actual area, capped at what was paid.
 */
export function TractorJobActions({ job: b, meId }: { job: Booking; meId: number }) {
  const t = useT();
  const j = t.tractorJob;
  const B = t.booking;
  const { locale } = useLocale();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [reviewee, setReviewee] = useState<{ id: number; name: string } | null>(null);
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
      className={`btn btn-${style} w-full justify-center disabled:opacity-50`}
    >
      <Icon name={icon} size={18} />
      {label}
    </button>
  );

  const items: React.ReactNode[] = [];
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
  if (role === "customer" && stage === "awaiting_funding") items.push(<div key="pay">{btn(B.payIntoEscrow, "lock", () => setPanel("pay"))}</div>);
  if (role === "customer" && stage === "awaiting_confirmation")
    items.push(<div key="confirm">{btn(B.confirmDone, "checkDone", () => setConfirm("done"))}</div>);
  if (works && stage === "ready")
    items.push(
      <div key="start" className="space-y-1">
        {btn(B.startJob, "play", () => run(() => startAction(b.id)), "primary", !canStart)}
        {!canStart && <p className="text-sm text-[var(--muted)]">{j.canStartOn(fmtDate(b.start_date))}</p>}
      </div>,
    );
  // On the work days, whoever works it can reach the farmer.
  if (works && ["ready", "in_progress"].includes(stage) && b.customer?.phone)
    items.push(
      <a key="call" href={`tel:${b.customer.phone.replace(/[^0-9+]/g, "")}`} className="btn btn-outline w-full justify-center">
        <Icon name="call" size={18} />
        {j.callFarmer}
      </a>,
    );
  if (works && stage === "in_progress") items.push(<div key="done">{btn(B.markDone, "checkDone", () => setPanel("complete"))}</div>);
  if (works && stage === "awaiting_confirmation")
    items.push(
      <p key="wait" className="text-sm text-[var(--muted)]">
        {B.nextWaitingCustomerConfirm}
      </p>,
    );
  if (stage === "completed")
    for (const r of b.review_targets ?? [])
      if (!r.reviewed)
        items.push(
          <div key={`review-${r.id}`}>
            {btn(j.reviewPerson(r.name), "star", () => {
              setReviewee({ id: r.id, name: r.name });
              setPanel("review");
            }, "outline")}
          </div>,
        );
  if (role === "customer" && ["open", "needs_operator", "awaiting_funding", "ready"].includes(stage))
    items.push(<div key="cancel">{btn(B.cancel, "closeCircle", () => setPanel("cancel"), "danger")}</div>);
  if (role === "provider" && ["needs_operator", "awaiting_funding", "ready"].includes(stage))
    items.push(<div key="withdraw">{btn(j.withdrawJob, "logout", () => setConfirm("withdraw"), "outline")}</div>);

  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      {items}
      {error && !panel && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <Panels panel={panel} booking={b} meId={meId} pending={pending} error={error} onClose={() => setPanel(null)} run={run} reviewee={reviewee} />
      <Sheet
        open={confirm != null}
        onClose={() => setConfirm(null)}
        title={confirm === "withdraw" ? j.withdrawJob : j.confirmWork}
      >
        <p className="mb-4 text-sm text-[var(--muted)]">{confirm === "withdraw" ? j.withdrawJobHint : B.confirmDoneBody}</p>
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
            {confirm === "withdraw" ? j.withdrawJob : B.confirmDoneCta}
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
      <InfoRow icon="receipt" label={j.bill} value={fmtMoney(bill, b.currency, locale)} />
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

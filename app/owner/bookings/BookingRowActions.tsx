"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import {
  acceptAction,
  agreePriceAction,
  completeAction,
  declineAction,
  proposePriceAction,
  startAction,
  withdrawAction,
} from "./actions";
import type { Booking, User } from "@/lib/api-types";

export function BookingRowActions({
  booking,
  operators,
}: {
  booking: Booking;
  operators: User[];
}) {
  const router = useRouter();
  const t = useT();
  const [open, setOpen] = useState<"accept" | "complete" | "counter" | null>(null);
  const [pending, start] = useTransition();
  const [operatorId, setOperatorId] = useState<number | "">("");
  const [price, setPrice] = useState<string>(String(booking.quoted_price ?? ""));
  const [actualHectares, setActualHectares] = useState<string>(
    String(booking.estimated_hectares ?? ""),
  );

  function refresh() {
    router.refresh();
  }

  function onAccept() {
    start(async () => {
      const r = await acceptAction(booking.id, {
        operator_id: operatorId ? Number(operatorId) : null,
        quoted_price: price ? Number(price) : null,
      });
      if (!r.ok) alert(r.message);
      else {
        setOpen(null);
        refresh();
      }
    });
  }

  function onDecline() {
    if (!confirm(t.owner.bookings.declineConfirm)) return;
    start(async () => {
      const r = await declineAction(booking.id);
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  function onStart() {
    start(async () => {
      const r = await startAction(booking.id);
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  function onComplete() {
    start(async () => {
      const r = await completeAction(booking.id, {
        actual_hectares: actualHectares ? Number(actualHectares) : null,
      });
      if (!r.ok) alert(r.message);
      else {
        setOpen(null);
        refresh();
      }
    });
  }

  function onAgree() {
    start(async () => {
      const r = await agreePriceAction(booking.id);
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  function onWithdraw() {
    if (!confirm(t.owner.bookings.withdrawConfirm)) return;
    start(async () => {
      const r = await withdrawAction(booking.id);
      if (!r.ok) alert(r.message);
      else refresh();
    });
  }

  function onPropose() {
    const value = Number(price);
    if (!value || value <= 0) {
      alert(t.owner.bookings.enterFinal);
      return;
    }
    start(async () => {
      const r = await proposePriceAction(booking.id, value);
      if (!r.ok) alert(r.message);
      else {
        setOpen(null);
        refresh();
      }
    });
  }

  if (booking.status === "pending") {
    return (
      <>
        {open !== "accept" ? (
          <div className="flex gap-1.5 justify-end">
            <button onClick={() => setOpen("accept")} className="btn btn-primary btn-sm">
              {t.owner.bookings.accept}
            </button>
            <button onClick={onDecline} disabled={pending} className="btn btn-outline btn-sm">
              {t.owner.bookings.decline}
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2 min-w-[220px]">
            {operators.length > 0 && (
              <select
                className="input"
                value={operatorId}
                onChange={(e) => setOperatorId(e.target.value ? Number(e.target.value) : "")}
              >
                <option value="">{t.owner.bookings.unassignedOperator}</option>
                {operators.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name}
                  </option>
                ))}
              </select>
            )}
            <input
              className="input"
              placeholder={t.owner.bookings.quoted}
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <div className="flex gap-1.5">
              <button onClick={onAccept} disabled={pending} className="btn btn-primary btn-sm flex-1">
                {t.owner.bookings.confirm}
              </button>
              <button onClick={() => setOpen(null)} className="btn btn-ghost btn-sm">
                {t.common.cancel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
  if (booking.status === "accepted") {
    // The job can't start until both sides have locked the price.
    if (booking.agreed_price == null) {
      const proposedByMe = booking.price_proposed_by != null && booking.price_proposed_by === booking.provider?.id;
      const canAgree = booking.quoted_price != null && booking.price_proposed_by != null && !proposedByMe;
      if (open === "counter") {
        return (
          <div className="flex flex-col gap-2 min-w-[220px]">
            <input
              className="input"
              placeholder={t.owner.bookings.quoted}
              type="number"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
            <div className="flex gap-1.5">
              <button onClick={onPropose} disabled={pending} className="btn btn-primary btn-sm flex-1">
                {t.owner.bookings.confirm}
              </button>
              <button onClick={() => setOpen(null)} className="btn btn-ghost btn-sm">
                {t.common.cancel}
              </button>
            </div>
          </div>
        );
      }
      return (
        <div className="flex flex-col gap-1.5 items-end">
          {proposedByMe && (
            <span className="text-xs text-[var(--muted)]">{t.owner.bookings.waitingAgreement}</span>
          )}
          <div className="flex gap-1.5 justify-end">
            {canAgree && (
              <button onClick={onAgree} disabled={pending} className="btn btn-primary btn-sm">
                {t.owner.bookings.agreeToPrice}
              </button>
            )}
            <button onClick={() => setOpen("counter")} className="btn btn-outline btn-sm">
              {t.owner.bookings.counterOffer}
            </button>
          </div>
        </div>
      );
    }
    // The job can only be started close to its scheduled time (mirrors
    // BookingPolicy::start). Hide the start button until the window opens and
    // explain why, instead of showing a button that the server will reject.
    const startOpensAt = booking.startable_at ? new Date(booking.startable_at) : null;
    const withinStartWindow = !startOpensAt || startOpensAt.getTime() <= Date.now();
    return (
      <div className="flex flex-col gap-1.5 items-end">
        {!withinStartWindow && (
          <span className="text-xs text-[var(--muted)] text-right">{t.owner.bookings.startWindowHint}</span>
        )}
        <div className="flex gap-1.5 justify-end">
          {withinStartWindow && (
            <button onClick={onStart} disabled={pending} className="btn btn-outline btn-sm">
              {t.owner.bookings.start}
            </button>
          )}
          <button onClick={onWithdraw} disabled={pending} className="btn btn-ghost btn-sm text-[var(--danger)]">
            {t.owner.bookings.withdraw}
          </button>
        </div>
      </div>
    );
  }
  if (booking.status === "in_progress") {
    return (
      <>
        {open !== "complete" ? (
          <button onClick={() => setOpen("complete")} className="btn btn-primary btn-sm">
            {t.owner.bookings.complete}
          </button>
        ) : (
          <div className="flex flex-col gap-2 min-w-[220px]">
            {booking.agreed_price != null && (
              <div className="text-xs text-[var(--muted)]">
                {t.owner.bookings.agreedPrice}:{" "}
                <span className="font-semibold text-[var(--foreground)]">
                  {booking.agreed_price} {booking.currency ?? "AZN"}
                </span>
                <div className="mt-0.5">{t.owner.bookings.priceLockedHint}</div>
              </div>
            )}
            <input
              className="input"
              placeholder={t.owner.bookings.actualHa}
              type="number"
              step="0.1"
              value={actualHectares}
              onChange={(e) => setActualHectares(e.target.value)}
            />
            <div className="flex gap-1.5">
              <button onClick={onComplete} disabled={pending} className="btn btn-primary btn-sm flex-1">
                {t.owner.bookings.confirm}
              </button>
              <button onClick={() => setOpen(null)} className="btn btn-ghost btn-sm">
                {t.common.cancel}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }
  return <span className="text-xs text-[var(--muted)]">–</span>;
}

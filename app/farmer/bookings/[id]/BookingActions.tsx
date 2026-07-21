"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { useLocale, useT } from "@/components/LocaleProvider";
import {
  agreePriceAction,
  cancelBookingAction,
  confirmDoneAction,
  payBookingAction,
  proposePriceAction,
  reviewBookingAction,
} from "./actions";
import type { BookingStatus } from "@/lib/api-types";

export function BookingActions({
  bookingId,
  status,
  currency,
  quotedPrice,
  agreedPrice,
  hasProposal,
  proposedByMe,
  cancellableUntil,
  suggestedAmount,
  cancellationFee = null,
  isPaid = false,
  isFunded = false,
  providerDoneAt = null,
  customerDoneAt = null,
  hasMyReview = false,
  proposedScheduledFor = null,
}: {
  bookingId: number;
  status: BookingStatus;
  currency: string | null;
  quotedPrice: number | null;
  agreedPrice: number | null;
  /** Someone has made a price proposal that is not agreed yet. */
  hasProposal: boolean;
  /** The current proposal was made by the viewer (the customer). */
  proposedByMe: boolean;
  cancellableUntil: string | null;
  suggestedAmount: number | null;
  /** Late-cancellation fee owed on a cancelled booking, if any. */
  cancellationFee?: number | null;
  /** The escrow has been released to the provider. */
  isPaid?: boolean;
  /** The buyer has funded escrow (money held). */
  isFunded?: boolean;
  /** The provider has marked their side done. */
  providerDoneAt?: string | null;
  /** The customer has confirmed done (releases escrow). */
  customerDoneAt?: string | null;
  /** The customer already reviewed this booking – hide the review form. */
  hasMyReview?: boolean;
  /** A schedule-change proposal awaiting consent (applied on agree). */
  proposedScheduledFor?: string | null;
}) {
  const router = useRouter();
  const t = useT();
  const { locale } = useLocale();
  const [pending, startTransition] = useTransition();
  const [amount, setAmount] = useState<string>(suggestedAmount != null ? String(suggestedAmount) : "");
  const [counter, setCounter] = useState<string>(quotedPrice != null ? String(quotedPrice) : "");
  const [counterOpen, setCounterOpen] = useState(false);
  const [method, setMethod] = useState<"cash" | "mobile_money" | "card" | "bank_transfer">(
    "mobile_money",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [rating, setRating] = useState<number>(0);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewDone, setReviewDone] = useState<boolean>(false);

  function onCancel() {
    // Past the free window with a committed price → confirm with the fee warning.
    const late =
      status !== "pending" &&
      agreedPrice != null &&
      cancellableUntil != null &&
      new Date(cancellableUntil).getTime() < Date.now();
    const message = late
      ? t.farmer.bookingDetail.lateCancelWarning
      : t.farmer.bookingDetail.cancelConfirm;
    if (!confirm(message)) return;
    startTransition(async () => {
      setError(null);
      const r = await cancelBookingAction(bookingId);
      if (!r.ok) setError(r.message);
      else router.refresh();
    });
  }

  function onAgree() {
    startTransition(async () => {
      setError(null);
      const r = await agreePriceAction(bookingId);
      if (!r.ok) setError(r.message);
      else router.refresh();
    });
  }

  function onPropose() {
    const value = parseFloat(counter);
    if (!value || value <= 0) {
      setError(t.farmer.bookingDetail.enterValidAmount);
      return;
    }
    startTransition(async () => {
      setError(null);
      const r = await proposePriceAction(bookingId, value);
      if (!r.ok) setError(r.message);
      else {
        setCounterOpen(false);
        router.refresh();
      }
    });
  }

  function onPay() {
    setError(null);
    setSuccess(null);
    const value = parseFloat(amount);
    if (!value || value <= 0) {
      setError(t.farmer.bookingDetail.enterValidAmount);
      return;
    }
    startTransition(async () => {
      const r = await payBookingAction(bookingId, {
        amount: value,
        method,
        currency: currency ?? undefined,
      });
      if (!r.ok) setError(r.message);
      else if (r.checkoutUrl) {
        // Redirect rail: hand the buyer to the hosted bank page. They return to
        // /pay/return, which confirms the escrow.
        setSuccess(t.farmer.bookingDetail.redirectingToPayment);
        window.location.href = r.checkoutUrl;
      } else {
        setSuccess(`${t.farmer.bookingDetail.paymentRecorded} · ${fmtMoney(value, currency, locale)}`);
        setAmount("");
        router.refresh();
      }
    });
  }

  function onConfirmDone() {
    if (!confirm(t.farmer.bookingDetail.confirmDoneConfirm)) return;
    startTransition(async () => {
      setError(null);
      const r = await confirmDoneAction(bookingId);
      if (!r.ok) setError(r.message);
      else router.refresh();
    });
  }

  function onReview() {
    if (!rating) {
      setReviewError(t.farmer.bookingDetail.selectRating);
      return;
    }
    startTransition(async () => {
      setReviewError(null);
      const r = await reviewBookingAction(bookingId, {
        rating,
        comment: reviewComment.trim() || undefined,
      });
      if (!r.ok) setReviewError(r.message);
      else {
        setReviewDone(true);
        router.refresh();
      }
    });
  }

  // Cancelling is free while pending or before the free-cancel deadline;
  // later it's still possible but the late-cancellation fee applies
  // (warned in the confirm dialog).
  const canCancel = ["pending", "accepted", "scheduled"].includes(status);
  // Reviews are left once per user, only after the job is completed.
  const canReview = status === "completed" && !hasMyReview && !reviewDone;
  // Escrow: the buyer funds upfront (held) once the price is agreed, then confirms
  // done to release the payout. Mirror BookingPolicy so we don't offer a rejected form.
  const owesCancellationFee = status === "cancelled" && (cancellationFee ?? 0) > 0;
  const canFund = agreedPrice != null && !isFunded && ["accepted", "scheduled", "in_progress"].includes(status);
  const canPay = canFund || owesCancellationFee;
  const inEscrow = isFunded && !isPaid && !["completed", "cancelled", "declined"].includes(status);
  const canConfirmDone =
    isFunded && providerDoneAt != null && customerDoneAt == null &&
    ["accepted", "scheduled", "in_progress"].includes(status);
  const negotiable = ["pending", "accepted", "scheduled"].includes(status);

  return (
    <>
      {negotiable && agreedPrice == null && (
        <Card>
          <CardHeader
            title={t.farmer.bookingDetail.priceAgreement}
            subtitle={
              quotedPrice != null
                ? `${proposedByMe ? t.farmer.bookingDetail.yourProposal : t.farmer.bookingDetail.theirProposal}: ${fmtMoney(quotedPrice, currency, locale)}`
                : t.farmer.bookingDetail.noPriceYet
            }
          />
          <div className="p-5 space-y-3 text-sm">
            {proposedScheduledFor && (
              <div className="text-xs font-semibold text-[#8a5a14]">
                {t.farmer.bookingDetail.proposedNewTime}:{" "}
                {fmtDateTime(proposedScheduledFor, locale)}
              </div>
            )}
            {proposedByMe && (
              <div className="text-xs text-[var(--muted)]">
                {t.farmer.bookingDetail.waitingAgreement}
              </div>
            )}
            {counterOpen ? (
              <div className="space-y-2">
                <label className="block">
                  <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.bookingDetail.priceAzn}
                  </span>
                  <input
                    className="input mt-1.5"
                    type="number"
                    step="0.01"
                    min={0.01}
                    value={counter}
                    onChange={(e) => setCounter(e.target.value)}
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    onClick={onPropose}
                    disabled={pending}
                    className="btn btn-primary flex-1 disabled:opacity-50"
                  >
                    {t.farmer.bookingDetail.proposePrice}
                  </button>
                  <button onClick={() => setCounterOpen(false)} className="btn btn-ghost">
                    {t.common.cancel}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                {hasProposal && !proposedByMe && (
                  <button
                    onClick={onAgree}
                    disabled={pending}
                    className="btn btn-primary flex-1 disabled:opacity-50"
                  >
                    {t.farmer.bookingDetail.agreeToPrice}
                  </button>
                )}
                <button
                  onClick={() => setCounterOpen(true)}
                  className="btn btn-outline flex-1"
                >
                  {quotedPrice != null
                    ? t.farmer.bookingDetail.counterOffer
                    : t.farmer.bookingDetail.proposePrice}
                </button>
              </div>
            )}
            <div className="text-xs text-[var(--muted)]">
              {t.farmer.bookingDetail.negotiationExplainer}
            </div>
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
          </div>
        </Card>
      )}
      {canConfirmDone && (
        <Card>
          <CardHeader
            title={t.farmer.bookingDetail.confirmDoneTitle}
            subtitle={t.farmer.bookingDetail.confirmDoneHint}
          />
          <div className="p-5 space-y-3 text-sm">
            <button
              onClick={onConfirmDone}
              disabled={pending}
              className="btn btn-primary w-full disabled:opacity-50"
            >
              {t.farmer.bookingDetail.confirmDoneCta}
            </button>
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
          </div>
        </Card>
      )}
      {inEscrow && !canConfirmDone && (
        <div className="p-3 rounded-lg bg-[#fdf3df] border border-[#eccf8a] text-xs text-[#8a5a14] text-center font-medium">
          {t.farmer.bookingDetail.inEscrowNote}
        </div>
      )}
      {canPay && (
        <Card>
          <CardHeader
            title={canFund ? t.farmer.bookingDetail.payIntoEscrow : t.farmer.bookingDetail.pay}
            subtitle={canFund ? t.farmer.bookingDetail.escrowNote : t.farmer.bookingDetail.payHint}
          />
          <div className="p-5 space-y-3 text-sm">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.common.amount} {currency ? `(${currency})` : "(AZN)"}
              </span>
              <input
                className="input mt-1.5"
                type="number"
                step="0.01"
                min={0.01}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.common.method}
              </span>
              <select
                className="input mt-1.5"
                value={method}
                onChange={(e) => setMethod(e.target.value as typeof method)}
              >
                <option value="mobile_money">{t.paymentMethod.mobile_money}</option>
                <option value="card">{t.paymentMethod.card}</option>
                <option value="bank_transfer">{t.paymentMethod.bank_transfer}</option>
                <option value="cash">{t.paymentMethod.cash}</option>
              </select>
            </label>
            <button
              onClick={onPay}
              disabled={pending}
              className="btn btn-primary w-full disabled:opacity-50"
            >
              {pending ? t.farmer.bookingDetail.submittingPayment : t.farmer.bookingDetail.submitPayment}
            </button>
            {success && (
              <div className="p-3 rounded-lg bg-[#e3f3e7] border border-[#bcdcc3] text-xs text-[#19582f]">
                {success}
              </div>
            )}
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
          </div>
        </Card>
      )}

      {canReview && (
        <Card>
          <CardHeader title={t.farmer.bookingDetail.reviewTitle} subtitle={t.farmer.bookingDetail.reviewHint} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setRating(n)}
                  aria-label={`${n}`}
                  className="text-2xl leading-none"
                  style={{ color: n <= rating ? "#f5a623" : "#d4d8cf" }}
                >
                  ★
                </button>
              ))}
            </div>
            <textarea
              className="input"
              rows={3}
              placeholder={t.farmer.bookingDetail.reviewComment}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
            />
            <button
              onClick={onReview}
              disabled={pending}
              className="btn btn-primary w-full disabled:opacity-50"
            >
              {t.farmer.bookingDetail.submitReview}
            </button>
            {reviewError && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {reviewError}
              </div>
            )}
          </div>
        </Card>
      )}
      {(hasMyReview || reviewDone) && status === "completed" && (
        <div className="p-3 rounded-lg bg-[#e3f3e7] border border-[#bcdcc3] text-xs text-[#19582f] text-center">
          {t.farmer.bookingDetail.reviewThanks}
        </div>
      )}

      {canCancel && (
        <Card>
          <CardHeader title={t.farmer.bookingDetail.needsChange} />
          <div className="p-5 space-y-2">
            <button
              onClick={onCancel}
              disabled={pending}
              className="btn btn-danger w-full disabled:opacity-50"
            >
              {t.farmer.bookingDetail.cancelBooking}
            </button>
            {status !== "pending" && cancellableUntil != null && (
              <div className="text-xs text-[var(--muted)] text-center">
                {fmtDateTime(cancellableUntil, locale)}
              </div>
            )}
          </div>
        </Card>
      )}
    </>
  );
}

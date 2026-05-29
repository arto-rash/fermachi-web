"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui";
import { fmtMoney } from "@/lib/format";
import { useLocale, useT } from "@/components/LocaleProvider";
import { cancelBookingAction, payBookingAction } from "./actions";
import type { BookingStatus } from "@/lib/api-types";

export function BookingActions({
  bookingId,
  status,
  currency,
}: {
  bookingId: number;
  status: BookingStatus;
  currency: string | null;
}) {
  const router = useRouter();
  const t = useT();
  const { locale } = useLocale();
  const [pending, startTransition] = useTransition();
  const [amount, setAmount] = useState<string>("");
  const [method, setMethod] = useState<"cash" | "mobile_money" | "card" | "bank_transfer">(
    "mobile_money",
  );
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function onCancel() {
    if (!confirm(t.farmer.bookingDetail.cancelConfirm)) return;
    startTransition(async () => {
      setError(null);
      const r = await cancelBookingAction(bookingId);
      if (!r.ok) setError(r.message);
      else router.refresh();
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
      else {
        setSuccess(`${t.farmer.bookingDetail.paymentRecorded} · ${fmtMoney(value, currency, locale)}`);
        setAmount("");
        router.refresh();
      }
    });
  }

  const canCancel = ["pending", "accepted"].includes(status);
  const canPay = ["accepted", "in_progress", "completed"].includes(status);

  return (
    <>
      {canPay && (
        <Card>
          <CardHeader title={t.farmer.bookingDetail.pay} subtitle={t.farmer.bookingDetail.payHint} />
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

      {canCancel && (
        <Card>
          <CardHeader title={t.farmer.bookingDetail.needsChange} />
          <div className="p-5">
            <button
              onClick={onCancel}
              disabled={pending}
              className="btn btn-danger w-full disabled:opacity-50"
            >
              {t.farmer.bookingDetail.cancelBooking}
            </button>
          </div>
        </Card>
      )}
    </>
  );
}

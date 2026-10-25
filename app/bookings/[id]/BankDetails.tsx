"use client";

import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { fmtMoney } from "@/lib/format";
import type { BankDetails as Bank } from "@/lib/api-types";

/**
 * Our account for a tractor-job bank transfer, each line with a copy button:
 * the amount, IBAN, recipient, VÖEN and the order number as the reference.
 */
export function BankDetails({
  bank,
  amount,
  currency,
  reference,
}: {
  bank: Bank | null;
  amount?: number | null;
  currency?: string | null;
  reference?: string | null;
}) {
  const t = useT();
  const p = t.tractorPay;
  const { locale } = useLocale();
  if (!bank || !bank.bank_iban) return <p className="text-sm text-[var(--muted)]">{p.noBank}</p>;
  const rows: [string, string, string?][] = [
    ...(amount != null ? ([[p.amount, fmtMoney(amount, currency, locale), String(amount)]] as [string, string, string][]) : []),
    ...(bank.bank_name ? ([[p.bankName, bank.bank_name]] as [string, string][]) : []),
    [p.iban, bank.bank_iban.replace(/(.{4})/g, "$1 ").trim(), bank.bank_iban],
    ...(bank.bank_recipient ? ([[p.recipient, bank.bank_recipient]] as [string, string][]) : []),
    ...(bank.bank_voen ? ([[p.voen, bank.bank_voen]] as [string, string][]) : []),
    ...(reference ? ([[p.purpose, reference]] as [string, string][]) : []),
  ];
  return (
    <ul className="divide-y divide-[var(--border)] rounded-[14px] border border-[var(--border)]">
      {rows.map(([label, shown, raw]) => (
        <CopyRow key={label} label={label} value={shown} copy={raw ?? shown} />
      ))}
    </ul>
  );
}

function CopyRow({ label, value, copy }: { label: string; value: string; copy: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  return (
    <li className="flex items-center gap-2 px-3 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-[var(--muted)]">{label}</div>
        <div className="break-words text-sm font-bold">{value}</div>
      </div>
      <button
        type="button"
        aria-label={`${t.tractorPay.copy}: ${label}`}
        onClick={() => {
          navigator.clipboard?.writeText(copy).then(
            () => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            },
            () => {},
          );
        }}
        className="btn btn-ghost btn-sm min-h-11 shrink-0"
      >
        <Icon name={copied ? "check" : "albums"} size={16} />
        <span className="text-xs">{copied ? t.tractorPay.copied : t.tractorPay.copy}</span>
      </button>
    </li>
  );
}

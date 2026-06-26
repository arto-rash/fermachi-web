"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, StatusBadge, Avatar, Chevron } from "@/components/ui";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking, BookingStatus } from "@/lib/api-types";

type SideKey = "all" | "buying" | "selling";
type StatusKey = "active" | "completed" | "cancelled" | "all";

const STATUS_SETS: Record<StatusKey, BookingStatus[] | null> = {
  active: ["pending", "accepted", "in_progress", "scheduled"],
  completed: ["completed"],
  cancelled: ["cancelled", "declined"],
  all: null,
};

function Chip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-[var(--primary)] border-[var(--primary)] text-white"
          : "bg-white border-[var(--border)] text-[var(--foreground)] hover:bg-[#f0f3ec]"
      }`}
    >
      {label}
    </button>
  );
}

/** One merged list for both marketplace sides – like the mobile Sifarişlərim
 *  tab: a buying/selling filter instead of two separate pages. */
export function BookingsList({ bookings, meId }: { bookings: Booking[]; meId: number }) {
  const t = useT();
  const { locale } = useLocale();
  const [side, setSide] = useState<SideKey>("all");
  const [statusKey, setStatusKey] = useState<StatusKey>("active");

  const sideFilters: { key: SideKey; label: string }[] = [
    { key: "all", label: t.farmer.bookings.fAll },
    { key: "buying", label: t.farmer.bookings.fBuying },
    { key: "selling", label: t.farmer.bookings.fSelling },
  ];
  const statusFilters: { key: StatusKey; label: string }[] = [
    { key: "active", label: t.farmer.bookings.fActive },
    { key: "completed", label: t.farmer.bookings.fCompleted },
    { key: "cancelled", label: t.farmer.bookings.fCancelled },
    { key: "all", label: t.farmer.bookings.fAll },
  ];

  const items = useMemo(() => {
    const statuses = STATUS_SETS[statusKey];
    return bookings.filter((b) => {
      if (statuses !== null && !statuses.includes(b.status)) return false;
      if (side === "all") return true;
      const selling = b.provider?.id === meId;
      return side === "selling" ? selling : !selling;
    });
  }, [bookings, side, statusKey, meId]);

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {sideFilters.map((f) => (
          <Chip key={f.key} label={f.label} active={side === f.key} onClick={() => setSide(f.key)} />
        ))}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {statusFilters.map((f) => (
          <Chip
            key={f.key}
            label={f.label}
            active={statusKey === f.key}
            onClick={() => setStatusKey(f.key)}
          />
        ))}
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-[var(--muted)] border-b">
              <tr>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableRef}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableServiceField}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableCounterparty}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableScheduled}</th>
                <th className="px-4 py-3 font-medium">{t.farmer.bookings.tableStatus}</th>
                <th className="px-4 py-3 font-medium text-right">{t.farmer.bookings.tableTotal}</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((b) => {
                const selling = b.provider?.id === meId;
                const counterparty = selling ? b.customer : b.provider;
                return (
                  <tr key={b.id} className="hover:bg-[#f6f8f3]">
                    <td className="px-4 py-3">
                      <div className="font-mono text-xs">{b.reference}</div>
                      <span
                        className={`badge mt-1 ${selling ? "badge-amber" : "badge-green"}`}
                      >
                        {selling ? t.farmer.bookings.fSelling : t.farmer.bookings.fBuying}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium">
                        {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                      </div>
                      <div className="text-xs text-[var(--muted)]">
                        {b.farm?.name ?? "–"}
                        {b.estimated_hectares
                          ? ` · ${b.estimated_hectares} ${t.common.hectares}`
                          : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {counterparty ? (
                        <div className="flex items-center gap-2">
                          <Avatar name={counterparty.name} color="#1f6b3a" size={26} />
                          <span className="text-sm">{counterparty.name}</span>
                        </div>
                      ) : (
                        <span className="text-[var(--muted)]">
                          {t.farmer.bookings.awaitingOwner}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">{fmtDateTime(b.scheduled_for, locale)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {fmtMoney(
                        b.final_price ?? b.agreed_price ?? b.quoted_price ?? 0,
                        b.currency,
                        locale,
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/farmer/bookings/${b.id}`}
                        className="inline-flex items-center gap-1 text-[var(--primary)] font-medium text-sm"
                      >
                        {t.common.open} <Chevron dir="right" size={13} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-sm text-[var(--muted)]">
                    {t.farmer.bookings.emptyHint}{" "}
                    <Link href="/farmer/book" className="inline-flex items-center gap-1 text-[var(--primary)] font-medium">
                      {t.farmer.bookings.bookOne} <Chevron dir="right" size={13} />
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Card, StatusBadge, Avatar, Chevron, Empty } from "@/components/ui";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { type Dict, tService } from "@/lib/i18n";
import type { Booking, BookingStatus } from "@/lib/api-types";

type StatusKey = "active" | "completed" | "cancelled" | "all";

const STATUS_SETS: Record<StatusKey, BookingStatus[] | null> = {
  active: ["pending", "accepted", "in_progress", "scheduled"],
  completed: ["completed"],
  cancelled: ["cancelled", "declined"],
  all: null,
};

type HintTone = "act" | "wait";

/**
 * The plain-language "what to do next" for a booking, from the current user's
 * side. Mirrors the mobile bookingHint / the server-enforced state machine so
 * the orders list shows at a glance whose move it is. "act" = your move (amber),
 * "wait" = waiting on the other side (blue).
 */
function bookingHint(b: Booking, selling: boolean, t: Dict): { label: string; tone: HintTone } | null {
  const B = t.farmer.bookings;
  const isCustomer = !selling;
  const isOrder = b.kind === "order";
  const terminal = b.status === "completed" || b.status === "cancelled" || b.status === "declined";
  const agreed = b.agreed_price != null;
  const funded = !!b.is_funded;
  const providerDone = b.provider_done_at != null;
  const customerDone = b.customer_done_at != null;
  const inEscrow = funded && !b.is_paid && !terminal;
  const canFund = isCustomer && agreed && !funded && !terminal && ["accepted", "scheduled", "in_progress"].includes(b.status);
  const canConfirmDone =
    isCustomer && funded && providerDone && !customerDone && !terminal &&
    (isOrder ? b.status === "accepted" || b.status === "scheduled" : b.status === "in_progress");

  if (b.status === "completed") return b.has_my_review ? null : { label: B.hintReview, tone: "act" };
  if (terminal) return null;
  if (isCustomer) {
    if (b.status === "pending") return { label: B.hintWaitAccept, tone: "wait" };
    if (!agreed) return { label: B.hintAgreePrice, tone: "act" };
    if (canFund) return { label: B.hintFund, tone: "act" };
    if (canConfirmDone) return { label: B.hintConfirm, tone: "act" };
    if (inEscrow) return { label: B.hintWaitWork, tone: "wait" };
    return null;
  }
  if (b.status === "pending") return { label: B.hintReviewRequest, tone: "act" };
  if (!agreed) return { label: B.hintAgreePrice, tone: "act" };
  if (!funded) return { label: B.hintWaitPayment, tone: "wait" };
  if (providerDone && !customerDone) return { label: B.hintWaitCustomerConfirm, tone: "wait" };
  return { label: B.hintDoWork, tone: "act" };
}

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

/** One merged list for both marketplace sides – like the mobile Sifarişlər
 *  tab: one status filter row; each row states its buying/selling side. */
export function BookingsList({ bookings, meId }: { bookings: Booking[]; meId: number }) {
  const t = useT();
  const { locale } = useLocale();
  const [statusKey, setStatusKey] = useState<StatusKey>("active");

  const statusFilters: { key: StatusKey; label: string }[] = [
    { key: "active", label: t.farmer.bookings.fActive },
    { key: "completed", label: t.farmer.bookings.fCompleted },
    { key: "cancelled", label: t.farmer.bookings.fCancelled },
    { key: "all", label: t.farmer.bookings.fAll },
  ];

  // Filter by status, attach each booking's next-action hint, then float the
  // orders that need YOUR action (the amber "act" hint) to the top.
  const items = useMemo(() => {
    const statuses = STATUS_SETS[statusKey];
    return bookings
      .filter((b) => statuses === null || statuses.includes(b.status))
      .map((b, i) => ({ b, i, hint: bookingHint(b, b.provider?.id === meId, t) }))
      .sort((x, y) => {
        const xa = x.hint?.tone === "act";
        const ya = y.hint?.tone === "act";
        return xa === ya ? x.i - y.i : xa ? -1 : 1;
      });
  }, [bookings, statusKey, meId, t]);

  return (
    <div className="space-y-3">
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

      {/* Card rows, like the mobile orders list — no data table. */}
      <div className="space-y-3">
        {items.map(({ b, hint }) => {
          const selling = b.provider?.id === meId;
          const counterparty = selling ? b.customer : b.provider;
          return (
            <Link key={b.id} href={`/farmer/bookings/${b.id}`} className="block press">
              <Card className="p-4 card-hover">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-[var(--muted)] font-medium">
                    <span className="font-mono">#{b.reference}</span>
                    <span aria-hidden>·</span>
                    <span className={selling ? "text-[var(--amber,#8a5a14)]" : "text-[var(--primary)]"}>
                      {selling ? t.farmer.bookings.fSelling : t.farmer.bookings.fBuying}
                    </span>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="mt-2 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold truncate">
                      {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {b.farm?.name ?? "–"}
                      {b.estimated_hectares ? ` · ${b.estimated_hectares} ${t.common.hectares}` : ""}
                      {" · "}
                      {fmtDateTime(b.scheduled_for, locale)}
                    </div>
                  </div>
                  <div className="shrink-0 font-bold text-[var(--primary)]">
                    {fmtMoney(b.final_price ?? b.agreed_price ?? b.quoted_price ?? 0, b.currency, locale)}
                  </div>
                </div>

                <div className="mt-3 pt-3 border-t border-[var(--border)] flex items-center justify-between">
                  {counterparty ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={counterparty.name} color="#1f6b3a" size={26} />
                      <span className="text-sm">{counterparty.name}</span>
                    </div>
                  ) : (
                    <span className="text-sm text-[var(--muted)]">{t.farmer.bookings.awaitingOwner}</span>
                  )}
                  <span className="inline-flex items-center gap-1 text-[var(--primary)] font-medium text-sm">
                    {t.common.open} <Chevron dir="right" size={13} />
                  </span>
                </div>

                {/* Next-action hint: amber = your move, blue = waiting on the other side. */}
                {hint && (
                  <div
                    className={`mt-3 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                      hint.tone === "act" ? "bg-[#fbedd2] text-[#8a5a14]" : "bg-[#dfeaf8] text-[#194d80]"
                    }`}
                  >
                    {hint.label}
                  </div>
                )}
              </Card>
            </Link>
          );
        })}
        {items.length === 0 && (
          /* Two different empties. Never ordered anything: offer the CTA. The
             status filter (which starts on "active") hid everything: say that,
             or someone whose orders are all done is told they never ordered. */
          <Card className="p-4">
            {bookings.length === 0 ? (
              <Empty
                icon="cart"
                hint={t.farmer.bookings.emptyHint}
                action={
                  <Link href="/farmer/book" className="btn btn-primary">
                    {t.farmer.bookings.bookOne}
                  </Link>
                }
              />
            ) : (
              <Empty icon="funnel" title={t.farmer.bookings.filterEmpty} />
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

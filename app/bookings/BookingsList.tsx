"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { StatusBadge, Avatar, Empty, Icon, pillClass, type IconName } from "@/components/ui";
import type { PageMeta } from "@/components/Pagination";
import { loadBookingsAction } from "./actions";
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
type Hint = { label: string; tone: HintTone; icon: IconName } | null;

/** A tractor job's next step, by its stage and my side of it (cards.dart _tractorHint). */
function tractorHint(b: Booking, t: Dict): Hint {
  const B = t.farmer.bookings;
  const j = t.tractorJob;
  const role = b.my_role;
  switch (b.stage) {
    case "open":
      return role === "customer"
        ? (b.offers_count ?? 0) > 0
          ? { label: j.hintPickOffer, tone: "act", icon: "list" }
          : { label: j.stage.open, tone: "wait", icon: "hourglass" }
        : null;
    case "needs_operator":
      return role === "provider"
        ? { label: j.hintFindOperator, tone: "act", icon: "person" }
        : { label: j.hintWaitOperator, tone: "wait", icon: "hourglass" };
    case "awaiting_funding":
      return role === "customer" ? { label: B.hintFund, tone: "act", icon: "card" } : { label: B.hintWaitPayment, tone: "wait", icon: "hourglass" };
    case "awaiting_bank":
      return { label: role === "customer" ? t.tractorPay.checking : t.tractorPay.checkingOwner, tone: "wait", icon: "hourglass" };
    case "ready":
    case "in_progress":
      return role === "customer" ? { label: B.hintWaitWork, tone: "wait", icon: "sync" } : { label: B.hintDoWork, tone: "act", icon: "wrench" };
    case "awaiting_confirmation":
      return role === "customer"
        ? { label: B.hintConfirm, tone: "act", icon: "checkDone" }
        : { label: B.hintWaitCustomerConfirm, tone: "wait", icon: "hourglass" };
    case "completed":
      return b.has_my_review ? null : { label: B.hintReview, tone: "act", icon: "star" };
  }
  return null;
}

/** Which side of a booking I'm on (an operator is neither customer nor owner). */
function isSelling(b: Booking, meId: number): boolean {
  return b.my_role ? b.my_role !== "customer" : b.provider?.id === meId;
}

function bookingHint(b: Booking, selling: boolean, t: Dict): Hint {
  if (b.kind === "tractor_job") return tractorHint(b, t);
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

  if (b.status === "completed") return b.has_my_review ? null : { label: B.hintReview, tone: "act", icon: "star" };
  if (terminal) return null;
  if (isCustomer) {
    if (b.status === "pending") return { label: B.hintWaitAccept, tone: "wait", icon: "hourglass" };
    if (!agreed) return { label: B.hintAgreePrice, tone: "act", icon: "tag" };
    if (canFund) return { label: B.hintFund, tone: "act", icon: "card" };
    if (canConfirmDone) return { label: B.hintConfirm, tone: "act", icon: "checkDone" };
    if (inEscrow) return { label: B.hintWaitWork, tone: "wait", icon: "sync" };
    return null;
  }
  if (b.status === "pending") return { label: B.hintReviewRequest, tone: "act", icon: "reader" };
  if (!agreed) return { label: B.hintAgreePrice, tone: "act", icon: "tag" };
  if (!funded) return { label: B.hintWaitPayment, tone: "wait", icon: "hourglass" };
  if (providerDone && !customerDone) return { label: B.hintWaitCustomerConfirm, tone: "wait", icon: "hourglass" };
  return { label: B.hintDoWork, tone: "act", icon: "wrench" };
}

/** One merged list for both marketplace sides – like the mobile Sifarişlər
 *  tab: one status filter row; each row states its buying/selling side. */
export function BookingsList({
  bookings,
  initialMeta,
  meId,
  roles = [],
}: {
  bookings: Booking[];
  initialMeta: PageMeta;
  meId: number;
  /** Extra sides for tractor accounts: "provider" (owner) and/or "operator". */
  roles?: ("provider" | "operator")[];
}) {
  const t = useT();
  const { locale } = useLocale();
  const [statusKey, setStatusKey] = useState<StatusKey>("active");
  const [role, setRole] = useState<"all" | "customer" | "provider" | "operator">("all");
  const [all, setAll] = useState<Booking[]>(bookings);
  const [meta, setMeta] = useState<PageMeta>(initialMeta);
  const [loadingMore, setLoadingMore] = useState(false);
  const hasMore = meta.current_page < meta.last_page;

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await loadBookingsAction(meta.current_page + 1);
      setAll((prev) => {
        const byId = new Map(prev.map((b) => [b.id, b]));
        for (const b of res.items) byId.set(b.id, b);
        return Array.from(byId.values());
      });
      setMeta(res.meta);
    } finally {
      setLoadingMore(false);
    }
  }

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
    return all
      .filter((b) => statuses === null || statuses.includes(b.status))
      .filter((b) =>
        role === "customer" ? !isSelling(b, meId) : role === "provider" ? b.provider?.id === meId : role === "operator" ? b.operator?.id === meId : true,
      )
      .map((b, i) => ({ b, i, hint: bookingHint(b, isSelling(b, meId), t) }))
      .sort((x, y) => {
        const xa = x.hint?.tone === "act";
        const ya = y.hint?.tone === "act";
        return xa === ya ? x.i - y.i : xa ? -1 : 1;
      });
  }, [all, statusKey, role, meId, t]);

  // Infinite scroll, and (as in the app) a status filter that leaves too few
  // rows keeps pulling pages until the screen is filled.
  const sentinel = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef(loadMore);
  useEffect(() => {
    loadMoreRef.current = loadMore;
  });
  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const io = new IntersectionObserver((es) => es[0]?.isIntersecting && void loadMoreRef.current(), {
      rootMargin: "400px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, items.length]);
  useEffect(() => {
    if (hasMore && !loadingMore && items.length < 8) void loadMoreRef.current();
  }, [hasMore, loadingMore, items.length]);

  return (
    <div className="mx-auto max-w-[720px] space-y-3 lg:max-w-none">
      {/* Open requests near you: the work feed one tap away. */}
      <Link
        href="/requests"
        className="flex items-center gap-2 rounded-[10px] bg-[var(--primary-soft)] px-3 py-2.5 text-[13px] font-bold text-[var(--primary)]"
      >
        <Icon name="megaphone" size={18} />
        <span className="min-w-0 flex-1 truncate">{t.nav.openRequests}</span>
        <Icon name="chevronForward" size={16} />
      </Link>

      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0">
        {statusFilters.map((f) => (
          <button key={f.key} type="button" onClick={() => setStatusKey(f.key)} className={pillClass(statusKey === f.key)}>
            {f.label}
          </button>
        ))}
      </div>

      {roles.length > 0 && (
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0">
          {(
            [
              ["all", t.tractorJob.roleAll],
              ["customer", t.tractorJob.roleMine],
              ...(roles.includes("provider") ? [["provider", t.tractorJob.roleOwner]] : []),
              ...(roles.includes("operator") ? [["operator", t.tractorJob.roleOperator]] : []),
            ] as [typeof role, string][]
          ).map(([k, label]) => (
            <button key={k} type="button" onClick={() => setRole(k)} className={pillClass(role === k, true)}>
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Phone: one column. Laptop: two, each row as tall as its taller card. */}
      {items.length > 0 && (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-stretch lg:gap-3 lg:space-y-0">
      {items.map(({ b, hint }) => {
        const selling = isSelling(b, meId);
        const counterparty = selling ? b.customer : b.provider;
        const price = b.final_price ?? (b.kind === "tractor_job" ? b.agreed_price ?? b.offered_total : b.quoted_price);
        return (
          <Link
            key={b.id}
            href={`/bookings/${b.id}`}
            className="card block p-4 transition-transform duration-150 active:scale-[0.97] lg:h-full"
          >
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1 truncate text-[13px] font-semibold text-[var(--muted)]">
                #{b.reference}
                <span className="px-1.5" aria-hidden>·</span>
                <span className={selling ? "text-[var(--green)]" : "text-[var(--blue)]"}>
                  {selling ? t.farmer.bookings.fSelling : t.farmer.bookings.fBuying}
                </span>
              </div>
              <StatusBadge status={b.status} />
            </div>

            <div className="mt-2 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-base font-bold">
                  {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
                </div>
                {b.farm ? (
                  <div className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-[var(--muted)]">
                    <Icon name="map" size={12} />
                    {b.farm.name}
                  </div>
                ) : b.quantity != null ? (
                  <div className="mt-0.5 flex items-center gap-1 truncate text-[13px] text-[var(--muted)]">
                    <Icon name="cube" size={12} />
                    {t.common.quantity} {b.quantity}
                  </div>
                ) : null}
              </div>
              {price != null && (
                <div className="shrink-0 text-base font-bold text-[var(--primary)]">{fmtMoney(price, b.currency, locale)}</div>
              )}
            </div>

            <div className="my-2 h-px bg-[var(--border)]" />

            <div className="flex items-center gap-2">
              {counterparty ? (
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <Avatar name={counterparty.name} src={counterparty.avatar_url} size={26} />
                  <span className="truncate text-[13px]">{counterparty.name}</span>
                </span>
              ) : (
                <span className="min-w-0 flex-1 text-[13px] text-[var(--muted)]">{t.farmer.bookings.awaitingOwner}</span>
              )}
              <span className="flex shrink-0 items-center gap-1 text-xs text-[var(--muted)]">
                <Icon name="calendar" size={11} />
                {fmtDateTime(b.scheduled_for, locale)}
              </span>
            </div>

            {/* Next step: amber = your move, blue = waiting on the other side. */}
            {hint && (
              <div
                className={`mt-2 flex items-center gap-1.5 rounded-[10px] px-2.5 py-[7px] text-xs font-bold ${
                  hint.tone === "act" ? "bg-[var(--amber-soft)] text-[var(--amber)]" : "bg-[var(--blue-soft)] text-[var(--blue)]"
                }`}
              >
                <Icon name={hint.icon} size={14} />
                {hint.label}
              </div>
            )}
          </Link>
        );
      })}
        </div>
      )}

      {items.length === 0 &&
        !hasMore &&
        (all.length === 0 ? (
          <Empty
            icon="receipt"
            hint={t.farmer.bookings.emptyHint}
            action={
              <Link href="/book" className="btn btn-primary">
                <Icon name="plus" size={18} />
                {t.home.placeAnOrder}
              </Link>
            }
          />
        ) : (
          <Empty icon="funnel" title={t.farmer.bookings.filterEmpty} />
        ))}

      {hasMore && (
        <div ref={sentinel} className="flex justify-center py-4" aria-live="polite">
          {loadingMore && (
            <span className="h-6 w-6 animate-spin rounded-full border-[2.4px] border-[var(--primary)] border-t-transparent" />
          )}
        </div>
      )}
    </div>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/AppShell";
import { Avatar, Card, CardHeader, StatusBadge } from "@/components/ui";
import { ApiError } from "@/lib/api";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale";
import { tPaymentMethod, tService } from "@/lib/i18n";
import { adminGetBooking } from "@/lib/services";
import { requireRole } from "@/lib/session";
import type { User } from "@/lib/api-types";
import { dateRange, tractorLabel, trimNum } from "@/lib/tractor";
import { HistoryCard } from "@/components/admin/HistoryCard";
import { PaymentReceivedButton, StatusCard } from "./AdminJobControls";

export const dynamic = "force-dynamic";

/**
 * One booking: who, what, when, the money, and the conversation; on a
 * tractor job also "Statusu dəyiş" and "Ödəniş alındı" (logged, both sides told).
 * Deliberately not the member booking page: an admin may perform every
 * booking action server-side, and a page built for the parties would offer
 * them all.
 */
export default async function AdminBookingPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("admin");
  const { id } = await params;
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  let res;
  try {
    res = await adminGetBooking(Number(id));
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound();
    throw e;
  }
  const b = res.data;
  const payments = res.payments ?? [];
  const tractor = b.kind === "tractor_job";
  const A = t.adminTractor;
  const j = t.tractorJob;
  const bk = t.admin.booking;
  const E = t.adminEdit;
  const money = (v: number | null | undefined) => (v != null ? fmtMoney(v, b.currency, locale) : "–");
  const quantity =
    b.quantity != null
      ? `${b.quantity}${b.listing?.unit ? ` ${b.listing.unit}` : ""}`
      : b.estimated_hectares != null
        ? `${b.estimated_hectares} ha`
        : "–";

  return (
    <div className="space-y-5">
      <PageHeader title={b.reference} />

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={b.status} />
        {tractor && b.stage && <span className="badge badge-blue">{j.stage[b.stage] ?? b.stage}</span>}
        {b.attention_reason && (
          <span className="badge badge-amber">{t.admin.attention.booking[b.attention_reason] ?? b.attention_reason}</span>
        )}
        {b.conversation_id && (
          <Link href={`/admin/conversations/${b.conversation_id}`} className="btn btn-outline btn-sm ml-auto">
            {bk.openChat}
          </Link>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title={bk.parties} />
          <div className="divide-y divide-[var(--border)]">
            <Party label={bk.customer} user={b.customer} />
            <Party label={tractor ? j.owner : bk.provider} user={b.provider} />
            {tractor && <Party label={A.operator} user={b.operator} />}
            {b.listing && (
              <Link href={`/admin/listings/${b.listing.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--border-soft)]">
                <span className="w-28 shrink-0 text-sm text-[var(--muted)]">{bk.listing}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{b.listing.title}</span>
              </Link>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={bk.details} />
          <dl className="space-y-2 p-5 text-sm">
            <Row label={t.admin.bookings.tService} value={tService(t, b.category?.slug, b.category?.name)} />
            <Row label={bk.requested} value={fmtDateTime(b.requested_at, locale)} />
            {tractor ? (
              <>
                <Row label={j.window} value={dateRange(b.window_start, b.window_end, locale)} />
                <Row label={j.workDays} value={dateRange(b.start_date, b.end_date, locale)} />
                <Row label={j.tractor} value={b.tractor ? tractorLabel(b.tractor) : "–"} />
                {b.offered_price_per_ha != null && (
                  <Row label={j.fixedPrice} value={`${j.perHa(trimNum(b.offered_price_per_ha))} · ${money(b.offered_total)}`} />
                )}
                {b.price_min_per_ha != null && b.price_max_per_ha != null && (
                  <Row label={j.priceRange} value={`${trimNum(b.price_min_per_ha)}–${trimNum(b.price_max_per_ha)} ₼/ha`} />
                )}
                {b.price_per_ha != null && <Row label={j.agreed} value={j.perHa(trimNum(b.price_per_ha))} />}
                {b.actual_hectares != null && <Row label={j.worked} value={`${trimNum(b.actual_hectares)} ha`} />}
              </>
            ) : (
              <Row label={bk.scheduled} value={fmtDateTime(b.scheduled_for, locale)} />
            )}
            <Row label={bk.quantity} value={quantity} />
            <Row label={bk.quoted} value={money(b.quoted_price)} />
            <Row label={bk.agreed} value={money(b.agreed_price)} />
            <Row label={bk.final} value={money(b.final_price)} />
            {b.delivery_fee != null && <Row label={bk.delivery} value={money(b.delivery_fee)} />}
            {b.provider_done_at && <Row label={bk.providerDone} value={fmtDateTime(b.provider_done_at, locale)} />}
            {b.customer_done_at && <Row label={bk.customerDone} value={fmtDateTime(b.customer_done_at, locale)} />}
          </dl>
          {b.notes && <p className="border-t border-[var(--border)] px-5 py-3 text-sm">{b.notes}</p>}
        </Card>
      </div>

      <Card>
        <CardHeader title={bk.payments} />
        {payments.length === 0 ? (
          <div className="px-5 py-6 text-sm text-[var(--muted)]">{bk.noPayments}</div>
        ) : (
          <ul className="divide-y divide-[var(--border)]">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                <span className="font-mono text-xs font-semibold">{p.reference ?? `#${p.id}`}</span>
                <span className="text-xs text-[var(--muted)]">{tPaymentMethod(t, p.method)}</span>
                <span className="text-xs text-[var(--muted)]">{fmtDateTime(p.created_at, locale)}</span>
                <span className="ml-auto flex items-center gap-3">
                  <StatusBadge status={p.status} />
                  <span className="font-semibold tabular-nums">{fmtMoney(p.amount, p.currency, locale)}</span>
                </span>
                {/* Where the money goes (tractor jobs split three ways). */}
                {tractor && p.payout_amount != null && (
                  <span className="w-full text-xs text-[var(--muted)]">
                    {A.split}: {A.ownerShare} {money(p.payout_amount)} · {A.operatorShare} {money(p.operator_payout_amount ?? 0)} · {A.commission}{" "}
                    {money(p.commission_amount)}
                    {(p.refunded_amount ?? 0) > 0 && ` · ${j.refunded} ${money(p.refunded_amount)}`}
                  </span>
                )}
                {/* Cash: the farmer paid the owner, who owes us the commission. */}
                {p.commission_owed && p.commission_amount != null && (
                  <span className="w-full text-xs font-semibold text-[var(--amber)]">
                    {E.commissionOwed}: {money(p.commission_amount)}
                  </span>
                )}
                {p.provider === "bank" && p.status === "pending" && (
                  <span className="flex w-full items-center gap-3">
                    <span className="badge badge-amber">{E.pendingBank}</span>
                    <span className="ml-auto">
                      <PaymentReceivedButton paymentId={p.id} small />
                    </span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </Card>

      {tractor && <StatusCard bookingId={b.id} />}

      {tractor && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader title={A.offers} />
            {(res.offers ?? []).length === 0 ? (
              <div className="px-5 py-6 text-sm text-[var(--muted)]">{j.noOffers}</div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {(res.offers ?? []).map((o) => (
                  <li key={o.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{o.provider?.name ?? "–"}</span>
                      <span className="block truncate text-xs text-[var(--muted)]">
                        {[o.equipment ? tractorLabel(o.equipment) : null, dateRange(o.start_date, o.end_date, locale)].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                    <span className="badge badge-gray">{A.offerStatus[o.status] ?? o.status}</span>
                    <span className="font-semibold tabular-nums">{j.perHa(trimNum(o.price_per_ha))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <CardHeader title={A.invites} />
            {(res.invites ?? []).length === 0 ? (
              <div className="px-5 py-6 text-sm text-[var(--muted)]">–</div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {(res.invites ?? []).map((i) => (
                  <li key={i.id} className="flex flex-wrap items-center gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{i.operator?.name ?? "–"}</span>
                      <span className="block truncate text-xs text-[var(--muted)]">{fmtDateTime(i.created_at, locale)}</span>
                    </span>
                    <span className="badge badge-gray">{j.inviteStatus[i.status] ?? i.status}</span>
                    <span className="font-semibold tabular-nums">{j.perHa(trimNum(i.rate_per_ha))}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <HistoryCard subjectType="booking" subjectId={b.id} />
    </div>
  );
}

function Party({ label, user }: { label: string; user: User | null | undefined }) {
  const body = (
    <>
      <span className="w-28 shrink-0 text-sm text-[var(--muted)]">{label}</span>
      {user ? (
        <>
          <Avatar name={user.name} src={user.avatar_url} size={32} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{user.name}</span>
            {user.phone && <span className="block truncate text-xs text-[var(--muted)]">{user.phone}</span>}
          </span>
        </>
      ) : (
        <span className="text-sm text-[var(--muted)]">–</span>
      )}
    </>
  );
  return user ? (
    <Link href={`/admin/users/${user.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-[var(--border-soft)]">
      {body}
    </Link>
  ) : (
    <div className="flex items-center gap-3 px-5 py-3">{body}</div>
  );
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

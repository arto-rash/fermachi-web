import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Field, StatusBadge, Avatar } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { FarmMap } from "@/components/FarmMap";
import { BookingChatLink } from "@/components/BookingChatLink";
import { getBooking, listProviderListings, pickArray } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireUser } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tBillingUnit, tService } from "@/lib/i18n";
import { BookingActions } from "./BookingActions";
import { BookingRowActions } from "@/app/farmer/bookings/BookingRowActions";
import type { User } from "@/lib/api-types";

export const dynamic = "force-dynamic";

export default async function BookingDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;
  const bookingId = Number(id);
  let booking;
  try {
    booking = await getBooking(bookingId);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  const isLive = booking.status === "in_progress";
  const farmName = booking.farm?.name ?? "–";

  // One detail page for both sides (like mobile): the customer pays/cancels,
  // the provider accepts/negotiates/starts/completes.
  const isCustomer = booking.customer?.id === user.id;
  const isProvider = booking.provider?.id === user.id;

  const timeline = [
    { label: t.farmer.bookingDetail.requested, at: booking.requested_at, done: true },
    {
      label: t.farmer.bookingDetail.acceptedLabel,
      at: booking.requested_at,
      done: ["accepted", "in_progress", "completed"].includes(booking.status),
    },
    {
      label: t.farmer.bookingDetail.started,
      at: booking.started_at ?? booking.scheduled_for,
      done: ["in_progress", "completed"].includes(booking.status),
    },
    {
      label: t.farmer.bookingDetail.completedLabel,
      at: booking.completed_at ?? booking.scheduled_for,
      done: booking.status === "completed",
    },
  ];

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/farmer/bookings" className="hover:text-[var(--foreground)]">
          {t.farmer.bookingDetail.back}
        </Link>
      </div>
      <PageHeader
        title={[
          booking.listing?.title ?? tService(t, booking.category?.slug, booking.category?.name),
          // Goods bought at auction are collected, not delivered to a farm, so
          // there is nothing to name after the dot.
          booking.farm ? farmName : null,
        ]
          .filter(Boolean)
          .join(" · ")}
        subtitle={`${booking.reference} · ${t.farmer.bookingDetail.createdAt} ${fmtDateTime(booking.requested_at, locale)}`}
        actions={<StatusBadge status={booking.status} />}
      />

      {/* A won lot settles as an ordinary order, but the deadline is the
          auction's, so say so where the buyer is looking. */}
      {booking.auction_id && (
        <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border border-[var(--border)] bg-white px-4 py-3 text-sm">
          <span className="badge badge-green">{t.auction.orderFromAuction}</span>
          {booking.auction_payment_due_at && !booking.is_funded && (
            <span className="text-[var(--muted)]">
              {t.auction.payBy(fmtDateTime(booking.auction_payment_due_at, locale))}
            </span>
          )}
          <Link href={`/auctions/${booking.auction_id}`} className="ml-auto btn btn-ghost btn-sm">
            {t.auction.lot}
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          {isLive && (
            <Card>
              <CardHeader title={t.farmer.bookingDetail.liveTracking} />
              <div className="p-3">
                <MapView
                  height={280}
                  markers={[
                    { x: 22, y: 32, label: booking.provider?.name ?? farmName, tone: "primary", pulse: true },
                    { x: 64, y: 56, label: farmName, tone: "accent" },
                  ]}
                  route={{
                    points: [
                      { x: 22, y: 32 },
                      { x: 38, y: 40 },
                      { x: 52, y: 50 },
                      { x: 64, y: 56 },
                    ],
                  }}
                  caption={`${t.farmer.bookingDetail.started}: ${fmtDateTime(booking.started_at ?? booking.scheduled_for, locale)}`}
                />
              </div>
            </Card>
          )}

          <Card>
            <CardHeader title={t.farmer.bookingDetail.timeline} />
            <ol className="p-5 space-y-4">
              {timeline.map((it, i) => (
                <li key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ background: it.done ? "var(--primary)" : "#d4d8cf" }}
                    />
                    {i < timeline.length - 1 && (
                      <span
                        className="w-px flex-1 mt-1"
                        style={{ background: it.done ? "var(--primary)" : "#d4d8cf" }}
                      />
                    )}
                  </div>
                  <div className="pb-2">
                    <div className={`text-sm font-medium ${it.done ? "" : "text-[var(--muted)]"}`}>
                      {it.label}
                    </div>
                    {/* Only show a timestamp for steps that have actually happened;
                        otherwise a pending booking looks accepted/started/completed. */}
                    <div className="text-xs text-[var(--muted)]">
                      {it.done && it.at ? fmtDateTime(it.at, locale) : "–"}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          {booking.notes && (
            <Card>
              <CardHeader title={t.farmer.bookingDetail.yourNotes} />
              <div className="p-5 text-sm whitespace-pre-wrap">{booking.notes}</div>
            </Card>
          )}

          {booking.farm && (
            <Card>
              <CardHeader
                title={booking.farm.name}
                subtitle={`${
                  booking.farm.size_hectares != null
                    ? `${booking.farm.size_hectares} ${t.common.hectares} · `
                    : ""
                }${booking.farm.primary_crop ?? "–"}`}
              />
              <div className="p-3">
                <FarmMap
                  readOnly
                  height={220}
                  initialBoundary={booking.farm.boundary}
                  initialPoint={
                    booking.farm.boundary
                      ? null
                      : { lat: booking.farm.latitude, lng: booking.farm.longitude }
                  }
                  center={{ lat: booking.farm.latitude, lng: booking.farm.longitude }}
                />
              </div>
            </Card>
          )}

          {!booking.farm && booking.location?.lat != null && booking.location?.lng != null && (
            <Card>
              <CardHeader title={t.request.locationTitle} subtitle={booking.location.address ?? undefined} />
              <div className="p-3">
                <FarmMap
                  readOnly
                  height={220}
                  initialPoint={{ lat: booking.location.lat, lng: booking.location.lng }}
                  center={{ lat: booking.location.lat, lng: booking.location.lng }}
                />
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader title={t.farmer.bookingDetail.booking} />
            <div className="p-5 grid grid-cols-2 gap-4">
              <Field label={t.farmer.bookingDetail.reference} value={booking.reference} />
              <Field label={t.common.status} value={<StatusBadge status={booking.status} />} />
              <Field
                label={t.common.service}
                value={tService(t, booking.category?.slug, booking.category?.name)}
              />
              <Field
                label={t.farmer.bookingDetail.billing}
                value={tBillingUnit(t, booking.listing?.price_unit ?? booking.category?.default_price_unit)}
              />
              <Field
                label={t.common.scheduled}
                value={fmtDateTime(booking.scheduled_for, locale)}
              />
              <Field
                label={t.farmer.bookingDetail.estimated}
                value={
                  booking.estimated_hectares
                    ? `${booking.estimated_hectares} ${t.common.hectares}`
                    : booking.estimated_hours
                    ? `${booking.estimated_hours} h`
                    : "–"
                }
              />
              <Field
                label={t.farmer.bookingDetail.quotedLabel}
                value={fmtMoney(booking.quoted_price ?? 0, booking.currency, locale)}
              />
              <Field
                label={t.farmer.bookingDetail.agreedPrice}
                value={
                  booking.agreed_price != null
                    ? fmtMoney(booking.agreed_price, booking.currency, locale)
                    : "–"
                }
              />
              <Field
                label={t.farmer.bookingDetail.final}
                value={
                  booking.final_price
                    ? fmtMoney(booking.final_price, booking.currency, locale)
                    : "–"
                }
              />
              {booking.delivery_method && (
                <Field
                  label={t.farmer.bookingDetail.delivery}
                  value={
                    booking.delivery_method === "pickup"
                      ? t.farmer.bookingDetail.deliveryPickup
                      : t.farmer.bookingDetail.deliverySeller
                  }
                />
              )}
              {booking.delivery_method === "seller_delivery" && booking.delivery_fee != null && (
                <Field
                  label={t.farmer.bookingDetail.deliveryFee}
                  value={fmtMoney(booking.delivery_fee, booking.currency, locale)}
                />
              )}
              {(booking.cancellation_fee ?? 0) > 0 && (
                <Field
                  label={t.farmer.bookingDetail.cancellationFee}
                  value={fmtMoney(booking.cancellation_fee, booking.currency, locale)}
                />
              )}
              {isCustomer && (booking.buyer_fee ?? 0) > 0 && (
                <Field
                  label={t.farmer.bookingDetail.serviceFee.replace(
                    "{rate}",
                    String(Math.round((booking.buyer_commission_rate ?? 0) * 100)),
                  )}
                  value={fmtMoney(booking.buyer_fee, booking.currency, locale)}
                />
              )}
              {isCustomer && booking.total_due != null && (booking.cancellation_fee ?? 0) === 0 && (
                <Field
                  label={t.farmer.bookingDetail.totalDueLabel}
                  value={fmtMoney(booking.total_due, booking.currency, locale)}
                />
              )}
              {isProvider && booking.provider_net != null && (booking.cancellation_fee ?? 0) === 0 && (
                <Field
                  label={t.farmer.bookingDetail.youReceive}
                  value={`${fmtMoney(booking.provider_net, booking.currency, locale)} · ${t.farmer.bookingDetail.afterCommission.replace(
                    "{rate}",
                    String(Math.round((booking.commission_rate ?? 0.2) * 100)),
                  )}`}
                />
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t.farmer.bookingDetail.tractorOperator} />
            <div className="p-5 space-y-4">
              {booking.listing ? (
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-lg bg-[var(--primary)]" />
                  <div>
                    <div className="font-semibold">{booking.listing.title}</div>
                    <div className="text-xs text-[var(--muted)]">
                      {booking.listing.attributes?.horsepower
                        ? `${booking.listing.attributes.horsepower as number} HP · `
                        : ""}
                      {booking.provider?.name ?? ""}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-sm text-[var(--muted)]">
                  {t.farmer.bookingDetail.ownerNoTractor}
                </div>
              )}
            </div>
          </Card>

          <BookingChatLink bookingId={booking.id} conversationId={booking.conversation_id} className="btn btn-outline btn-block" />

          {isProvider && !isCustomer && (
            <Card>
              <CardHeader title={t.owner.bookings.title} />
              <div className="p-5">
                <BookingRowActions booking={booking} />
              </div>
            </Card>
          )}

          {isCustomer && (
            <BookingActions
              bookingId={booking.id}
              status={booking.status}
              currency={booking.currency}
              quotedPrice={booking.quoted_price}
              agreedPrice={booking.agreed_price}
              hasProposal={booking.price_proposed_by != null && booking.quoted_price != null}
              proposedByMe={booking.price_proposed_by != null && booking.price_proposed_by === user.id}
              cancellableUntil={booking.cancellable_until}
              suggestedAmount={booking.total_due ?? booking.final_price ?? booking.agreed_price ?? booking.quoted_price}
              cancellationFee={booking.cancellation_fee}
              isPaid={booking.is_paid ?? false}
              isFunded={booking.is_funded ?? false}
              providerDoneAt={booking.provider_done_at ?? null}
              customerDoneAt={booking.customer_done_at ?? null}
              hasMyReview={booking.has_my_review ?? false}
              proposedScheduledFor={booking.proposed_scheduled_for}
            />
          )}
        </div>
      </div>
    </div>
  );
}

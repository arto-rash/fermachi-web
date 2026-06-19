import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card, CardHeader, Field, StatusBadge, Avatar, ProgressBar } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { BookingChatLink } from "@/components/BookingChatLink";
import { getBooking } from "@/lib/services";
import { ApiError } from "@/lib/api";
import { requireRole } from "@/lib/session";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { JobActions } from "./JobActions";

export const dynamic = "force-dynamic";

export default async function OperatorJobDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireRole("operator");
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;
  let booking;
  try {
    booking = await getBooking(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }
  const isLive = booking.status === "in_progress";

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/operator/jobs">{t.operator.job.back}</Link>
      </div>
      <PageHeader
        title={`${booking.listing?.title ?? tService(t, booking.category?.slug, booking.category?.name)} · ${booking.farm?.name ?? "–"}`}
        subtitle={`${booking.estimated_hectares ?? "–"} ${t.common.hectares} · ${fmtDateTime(booking.scheduled_for, locale)}`}
        actions={<StatusBadge status={booking.status} />}
      />

      <div className="grid lg:grid-cols-[1fr_360px] gap-4">
        <div className="space-y-4">
          <Card>
            <CardHeader title={t.operator.job.fieldMap} />
            <div className="p-3">
              <MapView
                height={280}
                markers={[
                  { x: 20, y: 28, label: t.common.operator, tone: "primary", pulse: isLive },
                  { x: 60, y: 58, label: booking.farm?.name, tone: "accent" },
                ]}
                route={{
                  points: [
                    { x: 20, y: 28 },
                    { x: 35, y: 40 },
                    { x: 47, y: 50 },
                    { x: 60, y: 58 },
                  ],
                }}
                caption={isLive ? t.operator.job.live : t.operator.job.plotWillUpdate}
              />
            </div>
          </Card>

          {booking.notes && (
            <Card>
              <CardHeader title={t.operator.job.noteFromFarmer} />
              <div className="p-5 text-sm whitespace-pre-wrap">{booking.notes}</div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <JobActions booking={booking} />

          <BookingChatLink bookingId={booking.id} conversationId={booking.conversation_id} className="btn btn-outline btn-block" />

          <Card>
            <CardHeader title={t.operator.job.progress} />
            <div className="p-5">
              {booking.estimated_hectares ? (
                <>
                  <div className="text-3xl font-semibold">
                    {Math.round(((booking.actual_hectares ?? 0) / booking.estimated_hectares) * 100)}%
                  </div>
                  <div className="text-xs text-[var(--muted)] mb-2">
                    {booking.actual_hectares ?? 0} / {booking.estimated_hectares} {t.common.hectares}
                  </div>
                  <ProgressBar
                    value={((booking.actual_hectares ?? 0) / booking.estimated_hectares) * 100}
                  />
                </>
              ) : (
                <div className="text-sm text-[var(--muted)]">{t.operator.job.noEstimate}</div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title={t.operator.job.customer} />
            <div className="p-5">
              <div className="flex items-center gap-3">
                <Avatar name={booking.customer.name} color="#1f6b3a" />
                <div>
                  <div className="font-medium">{booking.customer.name}</div>
                  <div className="text-xs text-[var(--muted)]">{booking.customer.phone ?? "–"}</div>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader title={t.operator.job.details} />
            <div className="p-5 grid grid-cols-2 gap-4">
              <Field
                label={t.common.service}
                value={tService(t, booking.category?.slug, booking.category?.name)}
              />
              <Field
                label={t.common.hectares}
                value={
                  booking.estimated_hectares
                    ? `${booking.estimated_hectares} ${t.common.hectares}`
                    : "–"
                }
              />
              <Field
                label={t.common.tractor}
                value={booking.listing?.title ?? "–"}
              />
              <Field
                label={t.operator.job.yourShare}
                value={fmtMoney(
                  Math.round((booking.final_price ?? booking.quoted_price ?? 0) * 0.15),
                  booking.currency,
                  locale,
                )}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

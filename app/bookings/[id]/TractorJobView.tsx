"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon, InfoRow, Tag } from "@/components/ui";
import { PhotoHeader, PhotoSheet } from "@/components/PhotoHeader";
import { PHOTOS } from "@/lib/photos";
import { fmtAmount, fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { BankDetails as Bank, Booking, User } from "@/lib/api-types";
import { BankDetails } from "./BankDetails";
import { dateRange, dayMonth, shortRange, tractorLabel, trimNum } from "@/lib/tractor";
import { jobHint } from "@/components/JobCard";
import { TakeJob } from "@/app/tractor/jobs/TakeJob";
import { OperatorSection } from "./OperatorSection";
import { TractorJobActions } from "./TractorJobActions";

// MapLibre is client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => <div className="h-[220px] w-full animate-pulse rounded-xl bg-[var(--border-soft)]" />,
});

/** The job's way from being taken to a review (the farmer's timeline). */
const FLOW = ["needs_operator", "awaiting_funding", "awaiting_bank", "ready", "in_progress", "awaiting_confirmation", "completed"];

/**
 * A tractor job as each side sees it (tractor_job_screens.dart), E · Tarla:
 * a photo header with the stage, then on the sheet the farmer's open job waits
 * for the first tractor owner to take it (first come, first served); a tractor
 * owner looking at it takes it, or sees why not; once taken, the money held,
 * who drives (call and chat) and the timeline.
 * OFFERS (disabled): the farmer's offer list, the owner's OfferSheet, the
 * driver hiring (OperatorSection's Hire) and moving the days were here.
 */
export function TractorJobView({
  booking: b,
  me,
  conversationId,
  whatsapp,
  photo,
  bank = null,
}: {
  /** Our account for a bank transfer (the farmer paying, or checking one). */
  bank?: Bank | null;
  booking: Booking;
  me: User;
  conversationId: number | null;
  /** The support WhatsApp number, for a job the viewer can't take. */
  whatsapp: string | null;
  /** The work's photo (uploaded, else the bundled one). */
  photo: string;
}) {
  const t = useT();
  const j = t.tractorJob;
  const z = t.tarla;
  const { locale } = useLocale();
  const isCustomer = b.my_role === "customer";
  const stage = b.stage ?? "open";
  const meId = me.id;
  const service = tService(t, b.category?.slug, b.category?.name);
  const ha = trimNum(b.estimated_hectares);
  const place = b.farm?.region_label ?? b.location?.region_label ?? b.farm?.name ?? null;
  // Where to work: the drawn field or the farm's, else the pin (or the farm's).
  const lat = b.location?.lat ?? b.farm?.latitude ?? null;
  const lng = b.location?.lng ?? b.farm?.longitude ?? null;
  const field = b.location?.boundary ?? b.farm?.boundary ?? null;
  const open = stage === "open";
  // The other side: the owner and driver see the farmer, the farmer the owner.
  const other = b.my_role === "customer" ? b.provider?.name : b.customer?.name;
  const upcoming = ["needs_operator", "awaiting_funding", "awaiting_bank", "ready"].includes(stage) && !!b.start_date;
  const tp = t.tractorPay;
  const cash = b.payment_method === "cash";
  const methodName = b.payment_method === "cash" ? tp.cash : b.payment_method === "bank_transfer" ? tp.bank : b.payment_method === "card" ? tp.card : null;
  const hint = jobHint(b, t);
  // The price is fixed when the farmer orders (else the typical one, for older jobs).
  const fixedTotal = b.offered_total ?? (b.reference_price_per_ha != null && b.estimated_hectares ? Math.round(b.reference_price_per_ha * b.estimated_hectares * 100) / 100 : null);
  const fixedPerHa = b.offered_price_per_ha ?? b.reference_price_per_ha ?? null;
  // Someone on the tractor side looking at an open job: take it, or why not.
  const taker = { ...b, can_take: b.can_take ?? (b.matching_equipment?.length ?? 0) > 0 };
  // The farmer's own move reads as "Sənin növbən" on the photo, too.
  const tag = hint?.mine && b.my_role === "customer" && stage !== "open" ? t.simple.yourTurn : (j.stage[stage] ?? stage);
  const days = b.start_date ? dateRange(b.start_date, b.end_date, locale) : dateRange(b.window_start, b.window_end, locale);

  return (
    <div className="mx-auto max-w-[720px]">
      <PhotoHeader
        src={!open && b.operator ? PHOTOS.cab : photo}
        focus={!open && b.operator ? "50% 30%" : "50% 50%"}
        alt={service}
        height={open ? 270 : 250}
        lgHeight={220}
        corner={<Tag tone="accent">{tag}</Tag>}
        title={open ? `${service}, ${ha} ha` : upcoming ? z.starts(dayMonth(b.start_date, locale)) : service}
        subtitle={
          open
            ? [place, shortRange(b.window_start, b.window_end, locale)].filter(Boolean).join(" · ")
            : [upcoming ? `${service}, ${ha} ha` : `${ha} ha`, other].filter(Boolean).join(" · ")
        }
      />
      <PhotoSheet>
        <div className="space-y-3">
          {/* 1. The next step. When it's mine, the action button below is the
              step itself; the line only shows while waiting on someone else. */}
          {hint && !hint.mine && !(open && isCustomer) && !(isCustomer && (stage === "awaiting_bank" || (stage === "ready" && cash))) && (
            <div
              className={`flex items-center gap-2.5 rounded-[18px] px-4 py-3 text-[15px] font-extrabold ${
                hint.mine ? "bg-[var(--amber-soft)] text-[var(--amber)]" : "bg-[var(--blue-soft)] text-[var(--blue)]"
              }`}
            >
              <Icon name={hint.icon} size={20} />
              {hint.label}
            </div>
          )}
          <TractorJobActions job={b} meId={meId} bank={bank} />

          {/* A bank transfer the farmer sent: we check it, then the job is ready. */}
          {stage === "awaiting_bank" && isCustomer && (
            <Card className="space-y-3 p-4">
              <div className="flex items-start gap-3">
                <Icon name="hourglass" size={22} className="mt-0.5 shrink-0 text-[var(--blue)]" />
                <div className="min-w-0">
                  <div className="text-[16px] font-extrabold">{tp.checking}</div>
                  <p className="text-sm text-[var(--muted)]">{tp.checkingSub}</p>
                </div>
              </div>
              <BankDetails bank={bank} amount={b.total_due ?? b.agreed_price} currency={b.currency} reference={b.reference} />
            </Card>
          )}

          {open && isCustomer && (
            // A status, tinted like the app's: not a card to act on.
            <div className="flex items-start gap-3 rounded-[20px] border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <Icon name="time" size={22} className="mt-0.5 shrink-0 text-[var(--muted)]" />
              <div className="min-w-0 space-y-0.5">
                <div className="text-[16px] font-extrabold">{t.simple.waitingOwner}</div>
                <p className="text-sm text-[var(--muted)]">{t.simple.waitingOwnerSub}</p>
              </div>
            </div>
          )}
          {open && !isCustomer && (
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <TakeJob job={taker} whatsapp={whatsapp} big />
            </Card>
          )}
          {!open && isCustomer && b.provider && stage !== "cancelled" && (
            <p className="px-1 text-sm font-semibold text-[var(--subtle)]">{t.simple.tookIt(b.provider.name)}</p>
          )}

          {/* 2. The money held, then who drives (call and chat). */}
          {/* Cash: nothing is held; the farmer pays the owner after the work. */}
          {!open && cash && !["cancelled", "completed"].includes(stage) && b.my_role !== "operator" && (
            <div className="flex items-center gap-3 rounded-[18px] bg-[var(--amber-soft)] px-3.5 py-3">
              <Icon name="cash" size={24} className="shrink-0 text-[var(--amber)]" />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-extrabold">{tp.method(tp.cashLower)}</div>
                <div className="text-xs text-[var(--subtle)]">{isCustomer ? tp.cashHint : tp.cashOwner}</div>
              </div>
            </div>
          )}
          {!open && !cash && b.is_funded && b.agreed_price != null && !["cancelled", "completed"].includes(stage) && b.my_role !== "operator" && (
            <div className="flex items-center gap-3 rounded-[18px] bg-[var(--green-soft)] px-3.5 py-3">
              <Icon name="shield" size={24} className="shrink-0 text-[var(--green)]" />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-extrabold">{z.protectedSum(fmtMoney(b.agreed_price, b.currency, locale))}</div>
                <div className="text-xs text-[var(--subtle)]">{z.paidAfterConfirm}</div>
              </div>
            </div>
          )}
          {/* The farmer's card for the owner who drives: call (once paid) and chat. */}
          {!open && isCustomer && b.operator && <OperatorSection job={b} me={me} candidates={null} conversationId={conversationId} />}

          {/* Where: the field on a map, and a way to drive there. */}
          {lat != null && lng != null && (
            <section className="space-y-1.5">
              <div className="overflow-hidden rounded-[20px]">
                <FarmMap
                  readOnly
                  mode={field ? "polygon" : "point"}
                  height={220}
                  initialBoundary={field}
                  initialPoint={field ? null : { lat, lng }}
                  center={{ lat, lng }}
                  zoom={15}
                />
              </div>
              <a
                href={`https://www.google.com/maps?q=${lat},${lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--primary)]"
              >
                <Icon name="pin" size={16} />
                {t.simple.openInMaps}
              </a>
            </section>
          )}

          {/* 3. One card with the facts. */}
          <Card className="p-4">
            <InfoRow icon="leaf" label={t.simple.work} value={`${service}, ${ha} ${t.common.hectares}`} />
            {b.farm ? (
              <InfoRow icon="map" label={j.farm} value={[b.farm.name, place !== b.farm.name ? place : null].filter(Boolean).join(" · ")} />
            ) : (
              (b.location?.address || place) && <InfoRow icon="map" label={t.booking.address} value={(b.location?.address ?? place)!} />
            )}
            <InfoRow icon="calendar" label={b.start_date ? j.workDays : t.simple.when} value={days} />
            {b.my_role !== "customer" && <InfoRow icon="person" label={t.simple.roleFarmer} value={b.customer.name} />}
            {b.my_role !== "provider" && b.provider && <InfoRow icon="business" label={t.simple.roleOwner} value={b.provider.name} />}
            {b.tractor && <InfoRow icon="tractor" label={j.tractor} value={tractorLabel(b.tractor)} />}
            {/* A company's job its driver took: who drives. */}
            {b.my_role === "provider" && b.operator && b.operator.id !== b.provider?.id && (
              <InfoRow icon="person" label={t.crew.driver} value={b.operator.name} />
            )}
            {open && fixedTotal != null && (
              <InfoRow icon="cash" label={j.fixedPrice} value={`${fmtMoney(fixedTotal, b.currency, locale)}${fixedPerHa != null ? ` · ${j.fromPerHa(fmtAmount(fixedPerHa))}` : ""}`} />
            )}
            {/* The driver's money is their own pay (on the driver card), not the deal. */}
            {!open && b.agreed_price != null && b.my_role !== "operator" && (
              <InfoRow icon="cash" label={j.agreed} value={`${fmtMoney(b.agreed_price, b.currency, locale)} · ${j.perHa(fmtAmount(b.price_per_ha))}`} />
            )}
            {methodName && b.my_role !== "operator" && <InfoRow icon="card" label={tp.choose} value={methodName} />}
            {b.funding_due_at && stage === "awaiting_funding" && b.my_role === "customer" && (
              <p className="pt-1 text-sm text-[var(--muted)]">{j.fundingDue(fmtDateTime(b.funding_due_at, locale))}</p>
            )}
          </Card>
          {b.notes && <p className="text-sm text-[var(--muted)]">{b.notes}</p>}

          {!open && stage !== "cancelled" && <Timeline job={b} />}
          <TractorJobActions job={b} meId={meId} part="more" />

          {/* The job's own chat. The driver card carries it for the farmer; the
              owner (who drives) has it here. */}
          {conversationId != null && !(isCustomer && !open && b.operator) && (
            <Link href={`/messages/${conversationId}`} className="btn btn-outline w-full justify-center">
              <Icon name="chat" size={18} />
              {t.booking.message}
            </Link>
          )}
        </div>
      </PhotoSheet>
    </div>
  );
}

/** Where an agreed job stands: done steps olive, the current one wheat. */
function Timeline({ job: b }: { job: Booking }) {
  const t = useT();
  const z = t.tarla;
  const { locale } = useLocale();
  const at = FLOW.indexOf(b.stage ?? "");
  const steps: { label: string; done: boolean; date?: string | null }[] = [
    { label: z.stepPicked, done: true, date: b.price_agreed_at ? dayMonth(b.price_agreed_at, locale) : null },
    { label: z.stepPaid, done: !!b.is_funded },
    { label: z.stepStarts, done: at >= FLOW.indexOf("in_progress"), date: b.start_date ? dayMonth(b.start_date, locale) : null },
    { label: z.stepWorking, done: at >= FLOW.indexOf("awaiting_confirmation"), date: b.started_at ? dayMonth(b.started_at, locale) : null },
    { label: z.stepConfirm, done: at >= FLOW.indexOf("completed") },
    { label: z.stepDone, done: at >= FLOW.indexOf("completed") && !!b.has_my_review, date: b.completed_at ? dayMonth(b.completed_at, locale) : null },
  ];
  const current = steps.findIndex((s) => !s.done);
  return (
    <Card className="px-4 pb-1.5 pt-4">
      <ol>
        {steps.map((s, i) => {
          const now = i === current;
          return (
            <li key={s.label} className="relative flex min-h-[34px] items-start gap-3">
              {i < steps.length - 1 && (
                <span className={`absolute bottom-[-2px] left-[10px] top-6 w-0.5 ${s.done ? "bg-[var(--primary)]" : "bg-[var(--border)]"}`} aria-hidden />
              )}
              {s.done ? (
                <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
                  <Icon name="check" size={12} />
                </span>
              ) : now ? (
                <span className="h-[22px] w-[22px] shrink-0 rounded-full border-[5px] border-[var(--amber-soft)] bg-[var(--accent)]" />
              ) : (
                <span className="h-[22px] w-[22px] shrink-0 rounded-full border-2 border-[var(--border)] bg-[var(--card)]" />
              )}
              <span className={`flex-1 pt-0.5 text-sm ${now ? "font-extrabold" : "font-semibold"} ${s.done || now ? "" : "text-[var(--muted)]"}`}>{s.label}</span>
              {s.date && (s.done || now) && <span className="pt-[3px] text-xs font-semibold text-[var(--muted)]">{s.date}</span>}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Card, Icon, InfoRow, SectionHeader, Tag, pillClass } from "@/components/ui";
import { BottomActionBar } from "@/components/BottomActionBar";
import { PhotoHeader, PhotoSheet } from "@/components/PhotoHeader";
import { Sheet } from "@/components/Sheet";
import { PHOTOS } from "@/lib/photos";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking, JobOffer, OperatorCandidates, User } from "@/lib/api-types";
import { dateRange, dayMonth, shortRange, tractorLabel, trimNum, ymd } from "@/lib/tractor";
import { jobHint } from "@/components/JobCard";
import { acceptOfferAction, agreeDatesAction, proposeDatesAction, withdrawOfferAction } from "@/app/tractor/actions";
import { OfferSheet } from "@/app/tractor/jobs/OfferSheet";
import { OperatorSection } from "./OperatorSection";
import { TractorJobActions } from "./TractorJobActions";

/** The job's way from an accepted offer to a review (the farmer's timeline). */
const FLOW = ["needs_operator", "awaiting_funding", "ready", "in_progress", "awaiting_confirmation", "completed"];

/**
 * A tractor job as each side sees it (tractor_job_screens.dart), E · Tarla:
 * a photo header with the stage, then on the sheet the farmer compares offers
 * and agrees to one; an owner sees their own offer; once agreed, the money
 * held, who drives (call and chat), the timeline and the days, which either
 * side can move and the other agrees to.
 */
export function TractorJobView({
  booking: b,
  offers,
  me,
  conversationId,
  candidates,
  photo,
}: {
  booking: Booking;
  offers: JobOffer[];
  me: User;
  conversationId: number | null;
  /** The owner's operator choices, while the job needs one. */
  candidates: OperatorCandidates | null;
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
  const canDrive = !!me.is_operator && me.operator_status === "approved";
  const service = tService(t, b.category?.slug, b.category?.name);
  const ha = trimNum(b.estimated_hectares);
  const place = b.farm?.region ?? b.farm?.name ?? null;
  const open = stage === "open";
  // The other side: the owner and driver see the farmer, the farmer the owner.
  const other = b.my_role === "customer" ? b.provider?.name : b.customer?.name;
  const upcoming = ["needs_operator", "awaiting_funding", "ready"].includes(stage) && !!b.start_date;
  // An owner who has already invited a driver is waiting, not choosing.
  const hint =
    stage === "needs_operator" && b.my_role === "provider" && candidates?.live_invite
      ? { label: t.simple.inviteSent, mine: false, icon: "hourglass" as const }
      : jobHint(b, t);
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
        title={open ? `${service}, ${z.hectaresTitle(ha)}` : upcoming ? z.starts(dayMonth(b.start_date, locale)) : service}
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
          {hint && !hint.mine && !(open && isCustomer) && (
            <div
              className={`flex items-center gap-2.5 rounded-[18px] px-4 py-3 text-[15px] font-extrabold ${
                hint.mine ? "bg-[var(--amber-soft)] text-[var(--amber)]" : "bg-[var(--blue-soft)] text-[var(--blue)]"
              }`}
            >
              <Icon name={hint.icon} size={20} />
              {hint.label}
            </div>
          )}
          {stage === "needs_operator" && b.my_role === "provider" && (
            <OperatorSection job={b} me={me} candidates={candidates} conversationId={conversationId} />
          )}
          <TractorJobActions job={b} meId={meId} />

          {open && isCustomer && <Offers job={b} offers={offers} />}
          {open && !isCustomer && <MyOffer job={b} offers={offers} canDrive={canDrive} drivesSelf={!!me.owner_profile?.drives_self} />}

          {/* 2. The money held, then who drives (call and chat). */}
          {!open && b.is_funded && b.agreed_price != null && !["cancelled", "completed"].includes(stage) && b.my_role !== "operator" && (
            <div className="flex items-center gap-3 rounded-[18px] bg-[var(--green-soft)] px-3.5 py-3">
              <Icon name="shield" size={24} className="shrink-0 text-[var(--green)]" />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-extrabold">{z.protectedSum(fmtMoney(b.agreed_price, b.currency, locale))}</div>
                <div className="text-xs text-[var(--subtle)]">{z.paidAfterConfirm}</div>
              </div>
            </div>
          )}
          {!open && !(stage === "needs_operator" && b.my_role === "provider") && (
            <OperatorSection job={b} me={me} candidates={candidates} conversationId={conversationId} />
          )}

          {/* 3. One card with the facts. */}
          <Card className="p-4">
            <InfoRow icon="leaf" label={t.simple.work} value={`${service}, ${ha} ${t.common.hectares}`} />
            {b.farm && <InfoRow icon="map" label={j.farm} value={[b.farm.name, place !== b.farm.name ? place : null].filter(Boolean).join(" · ")} />}
            <InfoRow icon="calendar" label={b.start_date ? j.workDays : t.simple.when} value={days} />
            {b.my_role !== "customer" && <InfoRow icon="person" label={t.simple.roleFarmer} value={b.customer.name} />}
            {b.my_role !== "provider" && b.provider && <InfoRow icon="business" label={t.simple.roleOwner} value={b.provider.name} />}
            {b.tractor && <InfoRow icon="tractor" label={j.tractor} value={tractorLabel(b.tractor)} />}
            {/* The driver's money is their own pay (on the driver card), not the deal. */}
            {!open && b.agreed_price != null && b.my_role !== "operator" && (
              <InfoRow icon="cash" label={j.agreed} value={`${fmtMoney(b.agreed_price, b.currency, locale)} · ${j.perHa(trimNum(b.price_per_ha))}`} />
            )}
            {b.funding_due_at && stage === "awaiting_funding" && b.my_role === "customer" && (
              <p className="pt-1 text-sm text-[var(--muted)]">{j.fundingDue(fmtDateTime(b.funding_due_at, locale))}</p>
            )}
          </Card>
          {b.notes && <p className="text-sm text-[var(--muted)]">{b.notes}</p>}

          {!open && stage !== "cancelled" && <Timeline job={b} />}
          {!open && <Dates job={b} meId={meId} />}
          <TractorJobActions job={b} meId={meId} part="more" />

          {/* The job's own chat. The driver card carries it for the farmer and the
              owner; the driver has no card of their own, so it's a button here. */}
          {conversationId != null && (open || !b.operator || b.my_role === "operator") && (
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
    { label: z.stepOperator, done: !!b.operator },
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

/** The farmer's view of an open job: every offer, sortable, one to agree to. */
function Offers({ job, offers }: { job: Booking; offers: JobOffer[] }) {
  const t = useT();
  const j = t.tractorJob;
  const z = t.tarla;
  const { locale } = useLocale();
  const router = useRouter();
  const [sort, setSort] = useState<"price" | "date" | "rating">("price");
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const pendingOffers = offers.filter((o) => o.status === "pending");
  const list = [...pendingOffers].sort((a, b) =>
    sort === "date"
      ? a.start_date.localeCompare(b.start_date)
      : sort === "rating"
        ? (b.provider?.rating_avg ?? 0) - (a.provider?.rating_avg ?? 0)
        : a.price_per_ha - b.price_per_ha,
  );
  // One smart tag per offer: the earliest start, the lowest price, or how far
  // above the farmer's range it is.
  const soonest = pendingOffers.length > 1 ? [...pendingOffers].sort((a, b) => a.start_date.localeCompare(b.start_date))[0]?.id : null;
  const cheapest = pendingOffers.length > 1 ? [...pendingOffers].sort((a, b) => a.price_per_ha - b.price_per_ha)[0]?.id : null;
  const selected = list.find((o) => o.id === picked) ?? list[0] ?? null;
  const ha = job.estimated_hectares ?? 0;

  function accept(o: JobOffer) {
    setError(null);
    start(async () => {
      const r = await acceptOfferAction(job.id, o.id);
      if (!r.ok) return setError(r.message);
      router.refresh();
    });
  }

  const agree = selected && (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold text-[var(--muted)]">
          {trimNum(ha)} ha × {trimNum(selected.price_per_ha)} ₼
        </div>
        <div className="display text-[26px]">{fmtMoney(selected.total_price ?? selected.price_per_ha * ha, job.currency, locale)}</div>
      </div>
      {/* The button names the person: agreeing needs no second "are you sure". */}
      <button type="button" disabled={pending} onClick={() => accept(selected)} className="btn btn-primary btn-lg max-w-[62%] truncate disabled:opacity-50">
        <span className="truncate">{z.agreeWith(selected.provider?.name ?? j.owner)}</span>
      </button>
    </div>
  );

  return (
    <div className="space-y-2.5">
      {list.length === 0 ? (
        <>
          <SectionHeader title={j.offers} />
          <Card className="p-4 text-sm text-[var(--muted)]">{j.noOffers}</Card>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-[15px] font-bold text-[var(--subtle)]">{z.pickOne(list.length)}</div>
            <div className="flex gap-1.5">
              {(
                [
                  ["price", j.sortPrice],
                  ["date", j.sortDate],
                  ["rating", "★"],
                ] as const
              ).map(([k, label]) => (
                <button key={k} type="button" onClick={() => setSort(k)} aria-label={k === "rating" ? j.sortRating : undefined} className={pillClass(sort === k, true)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {list.map((o) => {
            const on = selected?.id === o.id;
            const over = job.price_max_per_ha != null && o.price_per_ha > job.price_max_per_ha ? o.price_per_ha - job.price_max_per_ha : 0;
            const photo = o.provider?.avatar_url ?? o.equipment?.photos?.[0] ?? null;
            return (
              <div
                key={o.id}
                role="radio"
                aria-checked={on}
                tabIndex={0}
                onClick={() => setPicked(o.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setPicked(o.id)}
                className={`flex cursor-pointer items-center gap-3 rounded-[20px] p-3 pr-3.5 ${
                  on ? "border-2 border-[var(--primary)] bg-[var(--card)]" : "border border-[var(--border)] bg-[var(--card)]"
                } ${o.outside_range && !on ? "!bg-[var(--surface-2)]" : ""}`}
              >
                <Avatar name={o.provider?.name ?? "?"} src={photo} size={52} />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className={`truncate text-[15px] font-extrabold ${o.outside_range ? "text-[var(--muted)]" : ""}`}>{o.provider?.name ?? "–"}</div>
                  <div className="truncate text-xs text-[var(--muted)]">
                    {[o.equipment ? tractorLabel(o.equipment) : null, (o.provider?.rating_count ?? 0) > 0 ? `★ ${o.provider!.rating_avg.toFixed(1)}` : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Tag>{shortRange(o.start_date, o.end_date, locale)}</Tag>
                    {over > 0 ? (
                      <Tag tone="warn">{z.pricier(trimNum(over))}</Tag>
                    ) : o.id === soonest ? (
                      <Tag tone="ok">{z.soonest}</Tag>
                    ) : o.id === cheapest ? (
                      <Tag tone="ok">{z.cheapest}</Tag>
                    ) : null}
                  </div>
                  {o.note && <div className="text-xs text-[var(--muted)]">{o.note}</div>}
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  <div className={o.outside_range ? "text-[var(--muted)]" : ""}>
                    <span className="display text-2xl">{trimNum(o.price_per_ha)} ₼</span>
                    <span className="text-[11px] text-[var(--muted)]"> /ha</span>
                  </div>
                  {on ? (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
                      <Icon name="check" size={14} />
                    </span>
                  ) : (
                    <span className="h-6 w-6 rounded-full border-2 border-[var(--border)]" />
                  )}
                </div>
              </div>
            );
          })}
          {/* Phones: the total and the agree button stay in reach; laptops: under the list. */}
          <div className="hidden pt-2 lg:block">{agree}</div>
          <BottomActionBar>{agree}</BottomActionBar>
        </>
      )}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
    </div>
  );
}

/** An owner looking at an open job: their pending offer (change / withdraw) or a way to send one. */
function MyOffer({ job, offers, canDrive, drivesSelf }: { job: Booking; offers: JobOffer[]; canDrive: boolean; drivesSelf: boolean }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mine = offers.find((o) => o.status === "pending") ?? null;
  const canOffer = (job.matching_equipment?.length ?? 0) > 0;

  function withdraw() {
    if (!mine) return;
    setError(null);
    start(async () => {
      const r = await withdrawOfferAction(job.id, mine.id);
      if (!r.ok) return setError(r.message);
      router.refresh();
    });
  }

  return (
    <Card className="space-y-2 p-4">
      {mine ? (
        <>
          <div className="font-bold">{j.myOffer(trimNum(mine.price_per_ha))}</div>
          <div className="text-sm text-[var(--muted)]">{dateRange(mine.start_date, mine.end_date, locale)}</div>
          <div className="flex gap-2 pt-1">
            {canOffer && (
              <button type="button" onClick={() => setEditing(true)} className="btn btn-outline btn-sm">
                {j.editOffer}
              </button>
            )}
            <button type="button" onClick={withdraw} disabled={pending} className="btn btn-outline btn-sm disabled:opacity-50">
              {j.withdrawOffer}
            </button>
          </div>
        </>
      ) : canOffer ? (
        <button type="button" onClick={() => setEditing(true)} className="btn btn-primary w-full justify-center">
          {j.sendOffer}
        </button>
      ) : (
        <div className="text-sm text-[var(--muted)]">{j.noFreeTractor}</div>
      )}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {editing && (
        <OfferSheet
          job={job}
          referencePrice={job.reference_price_per_ha ?? null}
          canDrive={canDrive}
          drivesSelf={drivesSelf}
          existing={mine}
          open
          onClose={() => setEditing(false)}
        />
      )}
    </Card>
  );
}

/** Agreed days and how to move them (both sides agree). */
function Dates({ job: b, meId }: { job: Booking; meId: number }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const today = ymd(new Date());
  const first = b.window_start && b.window_start > today ? b.window_start : today;
  const [from, setFrom] = useState(b.start_date ?? "");
  const [to, setTo] = useState(b.end_date ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!["needs_operator", "awaiting_funding", "ready"].includes(b.stage ?? "") || b.my_role === "operator") return null;

  function run(f: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    start(async () => {
      const r = await f();
      if (!r.ok) return setError(r.message ?? null);
      setOpen(false);
      router.refresh();
    });
  }

  if (b.proposed_start_date) {
    const mine = b.dates_proposed_by === meId;
    return (
      <div className="space-y-2 rounded-xl bg-[var(--amber-soft)] p-4">
        <div className="font-semibold">{j.proposedDates(dateRange(b.proposed_start_date, b.proposed_end_date, locale))}</div>
        {mine ? (
          <div className="text-sm text-[var(--muted)]">{j.waitingDates}</div>
        ) : (
          <button type="button" disabled={pending} onClick={() => run(() => agreeDatesAction(b.id))} className="btn btn-primary btn-sm disabled:opacity-50">
            {j.agreeDates}
          </button>
        )}
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      </div>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="btn btn-outline w-full justify-center">
        {j.proposeDates}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={j.proposeDates}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <input
              type="date"
              aria-label={j.windowFrom}
              className="input"
              min={first}
              max={b.window_end ?? undefined}
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                if (!to || to < e.target.value) setTo(e.target.value);
              }}
            />
            <input
              type="date"
              aria-label={j.windowTo}
              className="input"
              min={from || first}
              max={b.window_end ?? undefined}
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          <button
            type="button"
            disabled={pending || !from || !to}
            onClick={() => run(() => proposeDatesAction(b.id, from, to))}
            className="btn btn-primary w-full justify-center disabled:opacity-50"
          >
            {j.proposeDates}
          </button>
        </div>
      </Sheet>
    </>
  );
}

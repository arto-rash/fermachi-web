"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Badge, Card, InfoRow, SectionHeader, Stars, pillClass } from "@/components/ui";
import type { BadgeTone } from "@/components/StatusBadge";
import { Sheet } from "@/components/Sheet";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking, JobOffer, OperatorCandidates, User } from "@/lib/api-types";
import { dateRange, tractorLabel, trimNum, ymd } from "@/lib/tractor";
import { acceptOfferAction, agreeDatesAction, proposeDatesAction, withdrawOfferAction } from "@/app/tractor/actions";
import { OfferSheet } from "@/app/tractor/jobs/OfferSheet";
import { OperatorSection } from "./OperatorSection";
import { TractorJobActions } from "./TractorJobActions";

const STAGE_TONE: Record<string, BadgeTone> = {
  open: "amber",
  needs_operator: "amber",
  awaiting_funding: "amber",
  ready: "blue",
  in_progress: "blue",
  awaiting_confirmation: "blue",
  completed: "green",
  cancelled: "gray",
};

/**
 * A tractor job as each side sees it (tractor_job_screens.dart): the farmer
 * compares offers and accepts one; an owner sees their own offer; once agreed,
 * either side can move the days and the other agrees.
 */
export function TractorJobView({
  booking: b,
  offers,
  me,
  conversationId,
  candidates,
}: {
  booking: Booking;
  offers: JobOffer[];
  me: User;
  conversationId: number | null;
  /** The owner's operator choices, while the job needs one. */
  candidates: OperatorCandidates | null;
}) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const isCustomer = b.my_role === "customer";
  const stage = b.stage ?? "open";
  const meId = me.id;
  const canDrive = !!me.is_operator && me.operator_status === "approved";

  return (
    <div className="mx-auto max-w-[720px] space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="flex-1 text-[22px] font-extrabold">{tService(t, b.category?.slug, b.category?.name)}</h2>
        <Badge tone={STAGE_TONE[stage] ?? "gray"}>{j.stage[stage] ?? stage}</Badge>
      </div>
      <Card className="p-4">
        <InfoRow icon="resize" label={j.area} value={`${trimNum(b.estimated_hectares)} ${t.common.hectares}`} />
        <InfoRow icon="calendar" label={j.window} value={dateRange(b.window_start, b.window_end, locale)} />
        {(b.price_min_per_ha != null || b.price_max_per_ha != null) && (
          <InfoRow icon="cash" label={j.priceRange} value={`${trimNum(b.price_min_per_ha ?? 0)}–${trimNum(b.price_max_per_ha ?? 0)} ₼/${t.common.hectares}`} />
        )}
        {b.farm && <InfoRow icon="map" label={j.farm} value={b.farm.name} />}
        {!isCustomer && <InfoRow icon="person" label={j.farmer} value={b.customer.name} />}
      </Card>
      {b.notes && <p className="text-sm text-[var(--muted)]">{b.notes}</p>}

      {stage === "open" && isCustomer && <Offers job={b} offers={offers} />}
      {stage === "open" && !isCustomer && <MyOffer job={b} offers={offers} canDrive={canDrive} drivesSelf={!!me.owner_profile?.drives_self} />}
      {stage !== "open" && (
        <>
          <Card className="p-4">
            {b.provider && <InfoRow icon="business" label={j.owner} value={b.provider.name} />}
            {b.tractor && <InfoRow icon="tractor" label={j.tractor} value={tractorLabel(b.tractor)} />}
            <InfoRow icon="calendar" label={j.workDays} value={dateRange(b.start_date, b.end_date, locale)} />
            <InfoRow
              icon="cash"
              label={j.agreed}
              value={`${fmtMoney(b.agreed_price, b.currency, locale)} · ${j.perHa(trimNum(b.price_per_ha))}`}
            />
            {b.funding_due_at && (stage === "needs_operator" || stage === "awaiting_funding") && (
              <p className="pt-1 text-sm text-[var(--muted)]">{j.fundingDue(fmtDateTime(b.funding_due_at, locale))}</p>
            )}
          </Card>
          <OperatorSection job={b} me={me} candidates={candidates} />
          <Dates job={b} meId={meId} />
        </>
      )}

      <TractorJobActions job={b} meId={meId} />

      {/* The job's own chat: the farmer, the owner and the operator. */}
      {conversationId != null && (
        <Link href={`/messages/${conversationId}`} className="btn btn-outline w-full justify-center">
          {t.booking.message}
        </Link>
      )}
    </div>
  );
}

/** The farmer's view of an open job: every offer, sortable, one to accept. */
function Offers({ job, offers }: { job: Booking; offers: JobOffer[] }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const [sort, setSort] = useState<"price" | "date" | "rating">("price");
  const [confirming, setConfirming] = useState<JobOffer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const list = offers
    .filter((o) => o.status === "pending")
    .sort((a, b) =>
      sort === "date"
        ? a.start_date.localeCompare(b.start_date)
        : sort === "rating"
          ? (b.provider?.rating_avg ?? 0) - (a.provider?.rating_avg ?? 0)
          : a.price_per_ha - b.price_per_ha,
    );

  function accept(o: JobOffer) {
    setError(null);
    start(async () => {
      const r = await acceptOfferAction(job.id, o.id);
      if (!r.ok) return setError(r.message);
      setConfirming(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <SectionHeader title={j.offers} />
      {list.length === 0 ? (
        <Card className="p-4 text-sm text-[var(--muted)]">{j.noOffers}</Card>
      ) : (
        <>
          <div className="flex gap-2">
            {(
              [
                ["price", j.sortPrice],
                ["date", j.sortDate],
                ["rating", j.sortRating],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" onClick={() => setSort(k)} className={pillClass(sort === k, true)}>
                {label}
              </button>
            ))}
          </div>
          {list.map((o) => (
            <Card key={o.id} className="space-y-2 p-4">
              <div className="flex items-center gap-3">
                <Avatar name={o.provider?.name ?? "?"} src={o.provider?.avatar_url} size={36} />
                <div className="min-w-0 flex-1">
                  <div className="font-bold">{o.provider?.name ?? "–"}</div>
                  {(o.provider?.rating_count ?? 0) > 0 && <Stars value={o.provider!.rating_avg} count={o.provider!.rating_count ?? undefined} size={12} />}
                </div>
                <div className="text-right">
                  <div className="text-[16px] font-extrabold text-[var(--primary)]">{j.perHa(trimNum(o.price_per_ha))}</div>
                  {o.total_price != null && (
                    <div className="text-sm text-[var(--muted)]">
                      {j.total}: {fmtMoney(o.total_price, job.currency, locale)}
                    </div>
                  )}
                </div>
              </div>
              <div className="text-sm text-[var(--muted)]">
                {[o.equipment ? tractorLabel(o.equipment) : null, dateRange(o.start_date, o.end_date, locale)].filter(Boolean).join(" · ")}
              </div>
              {o.note && <div className="text-sm text-[var(--muted)]">{o.note}</div>}
              <div className="flex items-center gap-2">
                {o.outside_range && <Badge tone="amber">{j.outsideRange}</Badge>}
                <span className="flex-1" />
                <button type="button" onClick={() => setConfirming(o)} className="btn btn-primary btn-sm">
                  {j.accept}
                </button>
              </div>
            </Card>
          ))}
        </>
      )}
      <Sheet open={confirming != null} onClose={() => setConfirming(null)} title={j.acceptTitle}>
        <p className="mb-4 text-sm text-[var(--muted)]">{j.acceptBody}</p>
        {error && <p className="mb-3 text-sm text-[var(--danger)]">{error}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => setConfirming(null)} className="btn btn-outline flex-1 justify-center">
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => confirming && accept(confirming)}
            className="btn btn-primary flex-1 justify-center disabled:opacity-50"
          >
            {j.accept}
          </button>
        </div>
      </Sheet>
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

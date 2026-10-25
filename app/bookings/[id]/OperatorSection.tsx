"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Card, Icon, IconButton, InfoRow, Stars } from "@/components/ui";
import { Sheet } from "@/components/Sheet";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import type { Booking, OperatorCandidate, OperatorCandidates, User } from "@/lib/api-types";
import { trimNum } from "@/lib/tractor";
import { inviteOperatorAction, respondInviteAction, withdrawOperatorAction } from "@/app/tractor/actions";

/** Stages in which the job's operator can still change (before the work). */
const OPEN = ["needs_operator", "awaiting_funding", "awaiting_bank", "ready"];

/**
 * The operator block on a tractor job (operator_hire.dart): the owner hires,
 * everyone sees who drives, the operator sees their pay and can step off.
 * OFFERS (disabled): only the farmer's "who drives" card (Assigned) is in use
 * since 21 Oct 2026; the owner who takes a job drives it, so Hire is unused.
 */
export function OperatorSection({
  job,
  me,
  candidates,
  conversationId = null,
}: {
  job: Booking;
  me: User;
  candidates: OperatorCandidates | null;
  /** The job's chat, reached from the operator card. */
  conversationId?: number | null;
}) {
  if (!OPEN.includes(job.stage ?? "") && !job.operator) return null;
  if (!job.operator) {
    // The others see "waiting for a driver" in the next-step line already.
    return job.my_role === "provider" && candidates ? <Hire job={job} me={me} candidates={candidates} /> : null;
  }
  return <Assigned job={job} conversationId={conversationId} />;
}

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (f: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => {
    setError(null);
    start(async () => {
      const r = await f();
      if (!r.ok) return setError(r.message ?? null);
      after?.();
      router.refresh();
    });
  };
  return { pending, error, run };
}

function Hire({ job, me, candidates }: { job: Booking; me: User; candidates: OperatorCandidates }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const { pending, error, run } = useRun();
  const [picking, setPicking] = useState(false);
  const live = candidates.live_invite;
  const canDrive = !!me.is_operator && me.operator_status === "approved";

  return (
    <Card className="space-y-2 p-4">
      <div className="font-bold">{j.operator}</div>
      {live ? (
        <>
          <div className="font-semibold">{j.invitedOperator(live.operator?.name ?? "–", trimNum(live.rate_per_ha))}</div>
          <div className="text-sm text-[var(--muted)]">{j.inviteExpires(fmtDateTime(live.expires_at, locale))}</div>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => respondInviteAction(job.id, live.id, "cancel"))}
            className="btn btn-outline btn-sm disabled:opacity-50"
          >
            {j.cancelInvite}
          </button>
        </>
      ) : (
        <>
          <button type="button" onClick={() => setPicking(true)} className="btn btn-primary w-full justify-center">
            <Icon name="search" size={18} />
            {j.findOperator}
          </button>
          {canDrive && (
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => inviteOperatorAction(job.id, me.id, null))}
              className="btn btn-outline w-full justify-center disabled:opacity-50"
            >
              {j.driveMyself}
            </button>
          )}
        </>
      )}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      {picking && <Picker job={job} candidates={candidates} onClose={() => setPicking(false)} />}
    </Card>
  );
}

/** The operators the owner can invite, then the pay for the one picked. */
function Picker({ job, candidates, onClose }: { job: Booking; candidates: OperatorCandidates; onClose: () => void }) {
  const t = useT();
  const j = t.tractorJob;
  const { pending, error, run } = useRun();
  // One driver to choose from: already chosen.
  const [picked, setPicked] = useState<OperatorCandidate | null>(candidates.data.length === 1 ? candidates.data[0] : null);
  const [rate, setRate] = useState(candidates.suggested_rate_per_ha != null ? trimNum(candidates.suggested_rate_per_ha) : "");
  const value = rate.trim() === "" ? null : Number(rate.replace(",", "."));
  const ha = job.estimated_hectares ?? 0;

  return (
    <Sheet open onClose={onClose} title={j.inviteTitle}>
      <div className="space-y-2">
        {candidates.data.length === 0 && <p className="text-sm text-[var(--muted)]">{j.operatorsEmpty}</p>}
        {candidates.data.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setPicked(o)}
            className={`card flex w-full items-center gap-3 p-3 text-left ${picked?.id === o.id ? "!bg-[var(--primary-soft)]" : ""}`}
          >
            <Avatar name={o.name} src={o.avatar_url} size={40} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{o.name}</span>
              {o.rating_count > 0 && <Stars value={o.rating_avg} count={o.rating_count} size={12} />}
              <span className="block text-sm text-[var(--muted)]">
                {[
                  o.experience_years != null ? j.experienceYears(o.experience_years) : null,
                  j.distance(trimNum(o.distance_km)),
                  o.min_rate_per_ha != null ? j.minRate(trimNum(o.min_rate_per_ha)) : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
            </span>
            {picked?.id === o.id && <Icon name="checkCircle" filled className="text-[var(--primary)]" />}
          </button>
        ))}
        {picked && (
          <div className="space-y-1 pt-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium">{j.operatorPayPerHa}</span>
              <input className="input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            </label>
            {candidates.suggested_rate_per_ha != null && (
              <p className="text-sm text-[var(--muted)]">{j.suggestedPay(trimNum(candidates.suggested_rate_per_ha))}</p>
            )}
            {value != null && !Number.isNaN(value) && (
              <p className="text-sm text-[var(--muted)]">{j.payTotal(trimNum(Math.round(value * ha * 100) / 100))}</p>
            )}
            {/* A heads-up, never a block: the owner decides the pay. */}
            {value != null && !Number.isNaN(value) && picked.min_rate_per_ha != null && value < picked.min_rate_per_ha ? (
              <p className="rounded-lg bg-[var(--amber-soft)] p-2 text-sm text-[var(--amber)]">{j.payBelowMin(picked.name, trimNum(picked.min_rate_per_ha))}</p>
            ) : value != null && !Number.isNaN(value) && candidates.suggested_rate_per_ha != null && value < candidates.suggested_rate_per_ha ? (
              <p className="rounded-lg bg-[var(--amber-soft)] p-2 text-sm text-[var(--amber)]">{j.payLow(trimNum(candidates.suggested_rate_per_ha))}</p>
            ) : null}
          </div>
        )}
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        <button
          type="button"
          disabled={pending || !picked || value == null || Number.isNaN(value)}
          onClick={() => picked && run(() => inviteOperatorAction(job.id, picked.id, value), onClose)}
          className="btn btn-primary mt-2 w-full justify-center disabled:opacity-50"
        >
          {j.sendInvite}
        </button>
      </div>
    </Sheet>
  );
}

/** Who drives; the farmer sees the phone once the job is paid. */
function Assigned({ job, conversationId }: { job: Booking; conversationId: number | null }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const { pending, error, run } = useRun();
  const [confirming, setConfirming] = useState(false);
  const op = job.operator!;
  const mine = job.my_role === "operator";
  const phone = op.phone;

  // The driver never sees a card about themselves: only their pay (until the
  // settlement shows it) and the way out.
  if (mine) {
    const showPay = (job.operator_rate_per_ha ?? 0) > 0 && !["awaiting_confirmation", "completed"].includes(job.stage ?? "");
    const canLeave = OPEN.includes(job.stage ?? "");
    if (!showPay && !canLeave) return null;
    return (
      <Card className="space-y-2 p-3">
        {showPay && (
          <InfoRow
            icon="cash"
            label={j.yourPay}
            value={`${fmtMoney(job.operator_pay, job.currency, locale)} · ${j.perHa(trimNum(job.operator_rate_per_ha))}`}
          />
        )}
        {canLeave && (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-outline btn-sm">
            {j.withdrawOperator}
          </button>
        )}
        {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
        <Sheet open={confirming} onClose={() => setConfirming(false)} title={j.withdrawOperatorTitle}>
          <p className="mb-4 text-sm text-[var(--muted)]">{j.withdrawOperatorBody}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirming(false)} className="btn btn-outline flex-1 justify-center">
              {t.common.cancel}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => withdrawOperatorAction(job.id), () => router.push("/bookings"))}
              className="btn btn-danger flex-1 justify-center disabled:opacity-50"
            >
              {j.withdrawOperator}
            </button>
          </div>
        </Sheet>
      </Card>
    );
  }

  return (
    <Card className="space-y-2 p-3">
      <div className="flex items-center gap-3">
        <Avatar name={op.name} src={op.avatar_url} size={52} />
        <div className="min-w-0 flex-1">
          {/* The owner who took the job drives it: they read as the owner. */}
          <div className="text-xs font-bold text-[var(--muted)]">{op.id === job.provider?.id ? j.owner : j.operator}</div>
          <div className="truncate text-[15px] font-extrabold">
            {op.name}
            {(op.rating_count ?? 0) > 0 && ` · ★ ${op.rating_avg.toFixed(1)}`}
          </div>
        </div>
        {!mine && phone && (
          <a
            href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
            aria-label={j.call}
            title={j.call}
            className="icon-btn icon-btn-outline"
          >
            <Icon name="call" size={18} />
          </a>
        )}
        {/* Olive with a light icon: the icon takes the button's on-colour. */}
        {conversationId != null && <IconButton icon="chat" label={t.booking.message} tone="primary" href={`/messages/${conversationId}`} size={18} />}
      </div>
      {!mine && !phone && job.my_role === "customer" && job.stage !== "cancelled" && <p className="text-sm text-[var(--muted)]">{j.phoneAfterFunding}</p>}
      {job.my_role !== "customer" && (job.operator_rate_per_ha ?? 0) > 0 && (
        <InfoRow
          icon="cash"
          label={mine ? j.yourPay : j.operatorPay}
          value={`${fmtMoney(job.operator_pay, job.currency, locale)} · ${j.perHa(trimNum(job.operator_rate_per_ha))}`}
        />
      )}
      {mine && OPEN.includes(job.stage ?? "") && (
        <button type="button" onClick={() => setConfirming(true)} className="btn btn-outline btn-sm">
          {j.withdrawOperator}
        </button>
      )}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <Sheet open={confirming} onClose={() => setConfirming(false)} title={j.withdrawOperatorTitle}>
        <p className="mb-4 text-sm text-[var(--muted)]">{j.withdrawOperatorBody}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setConfirming(false)} className="btn btn-outline flex-1 justify-center">
            {t.common.cancel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => withdrawOperatorAction(job.id), () => router.push("/bookings"))}
            className="btn btn-danger flex-1 justify-center disabled:opacity-50"
          >
            {j.withdrawOperator}
          </button>
        </div>
      </Sheet>
    </Card>
  );
}

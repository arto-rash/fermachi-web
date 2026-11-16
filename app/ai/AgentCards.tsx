"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { fmtAmount, fmtDate, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { trimNum } from "@/lib/tractor";
import type { AiActionStatus, AiCard, AiCardJob } from "@/lib/api-types";
import { confirmAiActionAction } from "./actions";

/**
 * Köməkçi's cards under a reply. Nothing changes until Təsdiqlə is tapped.
 * Answer buttons only work on the latest reply (`onPick` absent elsewhere).
 */
export function AgentCards({ cards, onPick }: { cards: AiCard[]; onPick?: (text: string) => void }) {
  return (
    <div className="mt-2 flex flex-col gap-2.5">
      {cards.map((c, i) =>
        c.type === "choices" ? (
          <Choices key={`choices-${i}`} options={c.options} onPick={onPick} />
        ) : c.type === "order" ? (
          <OrderCard key={c.action_id ?? i} card={c} />
        ) : c.type === "cancel" ? (
          <CancelCard key={c.action_id} card={c} />
        ) : (
          <JobCard key={`job-${c.id}-${i}`} card={c} />
        ),
      )}
    </div>
  );
}

function useDates() {
  const { locale } = useLocale();
  return (a: string | null | undefined, b?: string | null) =>
    !a ? "–" : !b || b === a ? fmtDate(a, locale) : `${fmtDate(a, locale)} – ${fmtDate(b, locale)}`;
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border-soft)] py-2 text-sm last:border-b-0">
      <span className="text-[var(--muted)]">{label}</span>
      <span className="min-w-0 text-right font-semibold">{value}</span>
    </div>
  );
}

function Shell({ head, tone = "primary", children }: { head: React.ReactNode; tone?: "primary" | "danger"; children: React.ReactNode }) {
  return (
    <div className="overflow-hidden rounded-[18px] border border-[var(--border)] bg-[var(--card)]">
      <div className={`flex items-center justify-between gap-2 px-4 py-3 ${tone === "danger" ? "bg-[var(--danger-soft)]" : "bg-[var(--primary-soft)]"}`}>
        {head}
      </div>
      <div className="px-4 pb-4 pt-1">{children}</div>
    </div>
  );
}

/** Pending → Təsdiqlə; done / failed / expired → what happened. */
function useConfirm(actionId: string | undefined, initial: AiActionStatus | undefined, initialBooking: number | null) {
  const [status, setStatus] = useState<AiActionStatus>(initial ?? "pending");
  const [bookingId, setBookingId] = useState<number | null>(initialBooking);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const confirm = () =>
    actionId &&
    start(async () => {
      setError(null);
      const r = await confirmAiActionAction(actionId);
      if (r.ok) {
        setStatus("done");
        setBookingId(r.bookingId);
      } else {
        setStatus(r.expired ? "expired" : "failed");
        setError(r.message);
      }
    });
  return { status, bookingId, error, pending, confirm };
}

function OrderCard({ card }: { card: Extract<AiCard, { type: "order" }> }) {
  const t = useT();
  const a = t.agent;
  const dates = useDates();
  const c = useConfirm(card.action_id, card.status, card.result?.booking_id ?? null);
  const change = `/tractor/new?${new URLSearchParams({
    service: card.service.slug ?? "",
    farm: card.farm ? String(card.farm.id) : "none",
    ha: trimNum(card.hectares),
    from: card.window_start ?? "",
    to: card.window_end ?? "",
  })}`;

  return (
    <Shell
      head={
        <>
          <span className="[font-family:var(--font-display)] text-[17px] font-extrabold">{tService(t, card.service.slug, card.service.name)}</span>
          {card.price_per_ha != null && <span className="text-[13px] font-semibold text-[var(--primary)]">{a.perHa(fmtAmount(card.price_per_ha))}</span>}
        </>
      }
    >
      <Row label={a.field} value={card.farm?.name ?? a.pickOnMap} />
      <Row label={a.size} value={`${fmtAmount(card.hectares)} ha`} />
      <Row label={a.dates} value={dates(card.window_start, card.window_end)} />
      {card.notes && <Row label="" value={<span className="font-normal text-[var(--muted)]">{card.notes}</span>} />}
      <div className="flex items-baseline justify-between pt-2.5">
        <span className="text-sm font-semibold">{a.total}</span>
        <span className="[font-family:var(--font-display)] text-xl font-extrabold">{fmtMoney(card.total)}</span>
      </div>

      {card.needs_place ? (
        <Link href={change} className="btn btn-primary mt-3 flex h-12 w-full items-center justify-center gap-2">
          <Icon name="pin" size={18} /> {a.pickPlace}
        </Link>
      ) : c.status === "done" ? (
        <Done text={a.ordered} href={c.bookingId ? `/bookings/${c.bookingId}` : "/bookings"} link={a.openJob} />
      ) : c.status === "pending" ? (
        <>
          <div className="mt-3 flex gap-2.5">
            <Link href={change} className="btn btn-outline flex h-12 flex-1 items-center justify-center">
              {a.change}
            </Link>
            <button type="button" onClick={c.confirm} disabled={c.pending} className="btn btn-primary h-12 flex-[2] disabled:opacity-60">
              {c.pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : a.confirm}
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-[var(--muted)]">{a.nothingUntilConfirm}</p>
        </>
      ) : (
        <Problem text={c.status === "expired" ? a.expired : c.error || card.result?.message || a.failed} />
      )}
    </Shell>
  );
}

function CancelCard({ card }: { card: Extract<AiCard, { type: "cancel" }> }) {
  const t = useT();
  const a = t.agent;
  const dates = useDates();
  const c = useConfirm(card.action_id, card.status, card.result?.booking_id ?? null);
  return (
    <Shell
      tone="danger"
      head={
        <>
          <span className="[font-family:var(--font-display)] text-[17px] font-extrabold">{a.cancelTitle}</span>
          <span className="text-[13px] font-semibold">{card.fee ? a.cancelFee(fmtAmount(card.fee)) : a.cancelFree}</span>
        </>
      }
    >
      <Row label={tService(t, card.service.slug, card.service.name)} value={`${fmtAmount(card.hectares)} ha`} />
      <Row label={a.dates} value={dates(card.start_date ?? card.window_start, card.end_date ?? card.window_end)} />
      {c.status === "done" ? (
        <Done text={a.cancelled} href={card.id ? `/bookings/${card.id}` : "/bookings"} link={a.openJob} />
      ) : c.status === "pending" ? (
        <>
          <button type="button" onClick={c.confirm} disabled={c.pending} className="btn btn-danger mt-3 h-12 w-full disabled:opacity-60">
            {c.pending ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : a.cancelConfirm}
          </button>
          <p className="mt-2 text-center text-xs text-[var(--muted)]">{a.nothingUntilConfirm}</p>
        </>
      ) : (
        <Problem text={c.status === "expired" ? a.expired : c.error || card.result?.message || a.failed} />
      )}
    </Shell>
  );
}

const STEP_OF: Record<string, number> = {
  open: 0,
  needs_operator: 1,
  awaiting_funding: 1,
  awaiting_bank: 1,
  ready: 2,
  in_progress: 3,
  awaiting_confirmation: 3,
  completed: 4,
};

function JobCard({ card }: { card: AiCardJob & { type: "job" } }) {
  const t = useT();
  const a = t.agent;
  const dates = useDates();
  const step = STEP_OF[card.stage ?? ""] ?? -1;
  const cancelled = card.stage === "cancelled";
  return (
    <div className="rounded-[18px] border border-[var(--border)] bg-[var(--card)] p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="[font-family:var(--font-display)] text-[17px] font-extrabold">
          {tService(t, card.service.slug, card.service.name)} · {fmtAmount(card.hectares)} ha
        </span>
        <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${cancelled ? "bg-[var(--danger-soft)] text-[var(--danger)]" : "bg-[var(--info-soft)] text-[var(--info)]"}`}>
          {a.stage[card.stage ?? ""] ?? card.stage}
        </span>
      </div>
      {!cancelled && (
        <>
          <div className="mt-4 grid grid-cols-5 gap-1.5" aria-hidden>
            {a.steps.map((s, i) => (
              <span key={s} className={`h-1.5 rounded-full ${i <= step ? "bg-[var(--primary)]" : "bg-[var(--border-soft)]"}`} />
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-5 gap-1.5 text-[10.5px] text-[var(--muted)]">
            {a.steps.map((s, i) => (
              <span key={s} className={`truncate ${i === 0 ? "" : i === 4 ? "text-right" : "text-center"} ${i === step ? "font-bold text-[var(--foreground)]" : ""}`}>
                {s}
              </span>
            ))}
          </div>
        </>
      )}
      <div className="mt-3">
        <Row label={a.dates} value={dates(card.start_date ?? card.window_start, card.end_date ?? card.window_end)} />
        {card.operator && <Row label={a.driver} value={[card.operator, card.tractor].filter(Boolean).join(" · ")} />}
        <Row label={a.total} value={fmtMoney(card.total)} />
      </div>
      {card.id && (
        <Link href={`/bookings/${card.id}`} className="btn btn-outline mt-3 flex h-11 w-full items-center justify-center">
          {a.openJob}
        </Link>
      )}
    </div>
  );
}

function Choices({ options, onPick }: { options: string[]; onPick?: (text: string) => void }) {
  if (!onPick) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onPick(o)}
          className="min-h-11 rounded-full border-[1.5px] border-[var(--primary)] bg-[var(--card)] px-4 py-2 text-[15px] font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary-soft)] active:scale-[0.97]"
        >
          {o}
        </button>
      ))}
    </div>
  );
}

function Done({ text, href, link }: { text: string; href: string; link: string }) {
  return (
    <div className="mt-3 flex items-center justify-between gap-3 rounded-[12px] bg-[var(--primary-soft)] px-3 py-2.5">
      <span className="flex items-center gap-2 text-sm font-bold text-[var(--primary)]">
        <Icon name="checkCircle" size={18} /> {text}
      </span>
      <Link href={href} className="text-sm font-bold text-[var(--primary)] underline">
        {link}
      </Link>
    </div>
  );
}

function Problem({ text }: { text: string }) {
  return <p className="mt-3 rounded-[12px] bg-[var(--danger-soft)] px-3 py-2.5 text-sm text-[var(--danger)]">{text}</p>;
}

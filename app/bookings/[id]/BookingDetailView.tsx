"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Avatar, Card, Icon, InfoRow, SectionHeader, Stars, type IconName } from "@/components/ui";
import { statusTone, type BadgeTone } from "@/components/StatusBadge";
import { BottomActionBar } from "@/components/BottomActionBar";
import { Sheet } from "@/components/Sheet";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tListingType, tService, type Dict } from "@/lib/i18n";
import type { BankDetails as Bank, Booking } from "@/lib/api-types";
import { BankDetails } from "./BankDetails";
import {
  acceptAction,
  agreePriceAction,
  completeAction,
  declineAction,
  proposePriceAction,
  startAction,
  withdrawAction,
} from "../actions";
import { cancelBookingAction, confirmDoneAction, payBookingAction, reviewBookingAction } from "./actions";

// MapLibre is client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => <div className="h-[200px] w-full animate-pulse bg-[var(--border-soft)]" />,
});

/**
 * One order, as in the app (booking_detail_screen.dart): the status banner,
 * what to do next, the price card (with agree / counter inline), details,
 * where, the listing and the other side, the timeline. The actions sit in a
 * fixed bar on a phone and in the side column on a laptop; each opens a sheet.
 * These rules only MIRROR the server's state machine (FLOWS.md) to hide what
 * it would reject.
 */
export type Panel = "accept" | "propose" | "withdraw" | "complete" | "review" | "pay" | "cancel";
type Action = { id: string; label: string; icon: IconName; variant: "primary" | "outline" | "danger"; run: () => void };

const TONE_BG: Record<BadgeTone, string> = {
  green: "var(--green-soft)",
  amber: "var(--amber-soft)",
  red: "var(--red-soft)",
  blue: "var(--blue-soft)",
  gray: "var(--gray-soft)",
};
const TONE_FG: Record<BadgeTone, string> = {
  green: "var(--green)",
  amber: "var(--amber)",
  red: "var(--red)",
  blue: "var(--blue)",
  gray: "var(--gray)",
};

const STATUS_ICON: Record<string, IconName> = {
  pending: "hourglass",
  accepted: "checkCircle",
  scheduled: "checkCircle",
  in_progress: "sync",
  completed: "checkDone",
  cancelled: "closeCircle",
  declined: "closeCircle",
};

function headline(b: Booking, t: Dict): string {
  const B = t.booking;
  switch (b.status) {
    case "pending":
      return B.waitingForProvider;
    case "accepted":
      return B.accepted;
    case "scheduled":
      return B.scheduledStatus;
    case "in_progress":
      return B.inProgress;
    case "completed":
      return b.kind === "order" ? B.fulfilled : B.completedStatus;
    case "cancelled":
      return B.cancelledStatus;
    case "declined":
      return B.declined;
    default:
      return b.status;
  }
}

const n = (v: number) => String(Number.isInteger(v) ? v : Math.round(v * 100) / 100);

export function BookingDetailView({
  booking: b,
  meId,
  conversationId,
}: {
  booking: Booking;
  meId: number;
  conversationId: number | null;
}) {
  const t = useT();
  const B = t.booking;
  const { locale } = useLocale();
  const router = useRouter();
  const [panel, setPanel] = useState<Panel | null>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const isOrder = b.kind === "order";
  const isCustomer = b.customer?.id === meId;
  const isProvider = b.provider?.id === meId;
  const counterparty = isProvider ? b.customer : b.provider;
  const terminal = ["completed", "cancelled", "declined"].includes(b.status);
  const price = b.final_price ?? b.agreed_price ?? b.quoted_price;
  const agreed = b.agreed_price != null;
  const expired = !!b.is_expired;
  const negotiable = !!b.provider && !expired && ["pending", "accepted", "scheduled"].includes(b.status);
  const proposedByMe = b.price_proposed_by != null && b.price_proposed_by === meId;
  // Jobs start at most 2h before their time (server-enforced; startable_at says when).
  const [now] = useState(() => Date.now());
  const startWindowOpen = !b.startable_at || Date.parse(b.startable_at) <= now;
  const canCancel = !terminal && b.status !== "in_progress";
  const owesCancelFee = b.status === "cancelled" && (b.cancellation_fee ?? 0) > 0 && !b.is_paid;
  const funded = !!b.is_funded;
  const providerDone = b.provider_done_at != null;
  const customerDone = b.customer_done_at != null;
  const inEscrow = funded && !b.is_paid && !terminal;
  const canFund = isCustomer && agreed && !funded && !terminal && ["accepted", "scheduled", "in_progress"].includes(b.status);
  const canConfirmDone =
    isCustomer && funded && providerDone && !customerDone && !terminal &&
    (isOrder ? b.status === "accepted" || b.status === "scheduled" : b.status === "in_progress");

  let nextStep: string | null = null;
  if (!terminal) {
    if (isCustomer) {
      if (b.status === "pending") nextStep = B.nextWaitingAccept;
      else if (!agreed) nextStep = B.nextAgreePrice;
      else if (canFund) nextStep = B.nextFund;
      else if (canConfirmDone) nextStep = B.nextConfirm;
      else if (inEscrow) nextStep = B.nextWaitingWork;
    } else if (isProvider) {
      if (b.status === "pending") nextStep = B.nextReviewRequest;
      else if (!agreed) nextStep = B.nextAgreePrice;
      else if (!funded) nextStep = B.nextWaitingPayment;
      else if (providerDone && !customerDone) nextStep = B.nextWaitingCustomerConfirm;
      else nextStep = B.nextDoWork;
    }
  }

  function run(f: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) {
    setError(null);
    start(async () => {
      const r = await f();
      if (!r.ok) setError(r.message ?? B.actionFailed);
      else {
        after?.();
        setPanel(null);
        router.refresh();
      }
    });
  }

  const actions: Action[] = [];
  const add = (id: string, label: string, icon: IconName, run: () => void, variant: Action["variant"] = "primary") =>
    actions.push({ id, label, icon, variant, run });

  if (isCustomer) {
    if (canCancel) add("cancel", isOrder ? B.cancelOrder : B.cancelRequest, "closeCircle", () => setPanel("cancel"), "danger");
    if (owesCancelFee) add("pay", B.payCancellationFee, "card", () => setPanel("pay"));
    if (canFund) add("pay", B.payIntoEscrow, "lock", () => setPanel("pay"));
    if (canConfirmDone)
      add("confirmDone", B.confirmDone, "checkDone", () => {
        if (confirm(B.confirmDoneBody)) run(() => confirmDoneAction(b.id));
      });
    if (b.status === "completed" && !b.has_my_review) add("review", B.leaveReview, "star", () => setPanel("review"), "outline");
  }
  if (isProvider && !isCustomer) {
    if (b.status === "pending" && !expired) add("accept", B.accept, "checkCircle", () => setPanel("accept"));
    if (b.status === "pending") add("decline", B.decline, "closeCircle", () => setPanel("cancel"), "danger");
    if (!isOrder && agreed && funded && startWindowOpen && (b.status === "accepted" || b.status === "scheduled"))
      add("start", B.startJob, "play", () => run(() => startAction(b.id)));
    if (!providerDone && funded && agreed && (b.status === "in_progress" || (isOrder && (b.status === "accepted" || b.status === "scheduled"))))
      add("complete", B.markDone, "checkDone", () => setPanel("complete"));
    if ((isOrder && b.status === "accepted") || (!isOrder && (b.status === "accepted" || b.status === "scheduled")))
      add("withdraw", B.withdraw, "logout", () => setPanel("withdraw"), "danger");
    if (b.status === "completed" && !b.has_my_review) add("review", B.leaveReview, "star", () => setPanel("review"), "outline");
  }
  const showStartWindowHint =
    isProvider && !isOrder && agreed && funded && !startWindowOpen && (b.status === "accepted" || b.status === "scheduled");

  const tone: BadgeTone = expired ? "red" : statusTone(b.status);
  const cat = b.category ? tService(t, b.category.slug, b.category.name) : "";
  const headerTitle = b.listing?.title ?? (cat || (isOrder ? B.order : B.booking));

  const priceCaption = b.final_price != null
    ? B.finalPrice
    : agreed
      ? B.agreedPrice
      : b.quoted_price != null
        ? b.price_proposed_by == null
          ? B.quotedPrice
          : proposedByMe
            ? B.yourProposal
            : B.theirProposal
        : B.priceAgreement;

  const chip = (icon: IconName, label: string, bg: string, fg: string) => (
    <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: bg, color: fg }}>
      <Icon name={icon} filled size={13} />
      {label}
    </span>
  );

  const actionButtons = (
    <div className="space-y-2">
      {showStartWindowHint && <p className="text-center text-xs text-[var(--muted)]">{B.startWindowHint}</p>}
      {actions.map((a) => (
        <button
          key={a.id + a.label}
          type="button"
          onClick={a.run}
          disabled={pending}
          className={`btn w-full justify-center disabled:opacity-50 ${
            a.variant === "primary" ? "btn-primary" : a.variant === "danger" ? "btn-danger" : "btn-outline"
          }`}
        >
          <Icon name={a.icon} size={18} />
          {a.label}
        </button>
      ))}
      {error && !panel && <p className="text-center text-[13px] text-[var(--danger)]">{error}</p>}
    </div>
  );

  const map =
    b.farm != null ? (
      <FarmMap
        readOnly
        height={200}
        initialBoundary={b.farm.boundary}
        // The API sends coordinates as decimal strings.
        initialPoint={b.farm.boundary ? null : { lat: Number(b.farm.latitude), lng: Number(b.farm.longitude) }}
        center={{ lat: Number(b.farm.latitude), lng: Number(b.farm.longitude) }}
      />
    ) : b.location?.lat != null && b.location?.lng != null ? (
      <FarmMap
        readOnly
        height={200}
        initialPoint={{ lat: Number(b.location.lat), lng: Number(b.location.lng) }}
        center={{ lat: Number(b.location.lat), lng: Number(b.location.lng) }}
      />
    ) : null;

  return (
    <div className={actions.length > 0 ? "lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6" : ""}>
      <div className={`mx-auto max-w-[720px] space-y-3 ${actions.length > 0 ? "lg:mx-0 lg:max-w-none" : ""}`}>
        {/* Status banner. */}
        <div className="flex items-center gap-3 rounded-[14px] p-4" style={{ background: TONE_BG[tone], color: TONE_FG[tone] }}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--card)_60%,transparent)]">
            <Icon name={STATUS_ICON[b.status] ?? "dot"} size={24} />
          </span>
          <div className="min-w-0">
            <div className="text-lg font-extrabold">{expired ? B.expired : headline(b, t)}</div>
            <div className="text-[13px] opacity-85">{expired ? B.expiredHint : headerTitle}</div>
          </div>
        </div>

        {/* A won lot settles as an ordinary order with the auction's deadline. */}
        {b.auction_id != null && (
          <div className="flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--card)] px-4 py-3">
            <Icon name="gavel" size={18} className="text-[var(--primary)]" />
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold">{t.auction.orderFromAuction}</div>
              {b.auction_payment_due_at && !funded && (
                <div className="text-xs text-[var(--muted)]">{t.auction.payBy(fmtDateTime(b.auction_payment_due_at, locale))}</div>
              )}
            </div>
            {/* HƏRRAC (disabled): the lot page is parked.
            <Link href={`/auctions/${b.auction_id}`} className="px-1.5 py-2.5 text-sm font-bold text-[var(--primary)]">
              {t.auction.lot}
            </Link>
            */}
          </div>
        )}

        {nextStep && !expired && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--primary-soft)] px-4 py-3 text-[13px] font-semibold text-[var(--primary)]">
            <Icon name="chevronCircle" filled size={20} />
            <span>{nextStep}</span>
          </div>
        )}

        {(price != null || negotiable) && (
          <Card className="p-4">
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-[13px] text-[var(--muted)]">{priceCaption}</div>
                {price != null ? (
                  <div className="text-[28px] font-extrabold leading-tight text-[var(--primary)]">{fmtMoney(price, b.currency, locale)}</div>
                ) : (
                  <div className="text-base font-bold text-[var(--muted)]">{B.noPriceYet}</div>
                )}
                {isCustomer && (b.buyer_fee ?? 0) > 0 && b.status !== "cancelled" && (
                  <div className="text-[13px] text-[var(--muted)]">
                    {B.serviceFee(Math.round((b.buyer_commission_rate ?? 0) * 100))}: {fmtMoney(b.buyer_fee, b.currency, locale)}
                  </div>
                )}
                {b.total_due != null && price != null && b.total_due !== price && b.status !== "cancelled" && (
                  <div className="text-[13px] text-[var(--muted)]">
                    {B.totalDue}: {fmtMoney(b.total_due, b.currency, locale)}
                  </div>
                )}
              </div>
              <Icon
                name={b.final_price != null || agreed ? "checkCircle" : "cash"}
                filled={b.final_price != null || agreed}
                size={30}
                className={b.final_price != null || agreed ? "text-[var(--green)]" : "text-[var(--primary)]"}
              />
            </div>
            {agreed && b.final_price == null && (
              <p className="mt-2 text-[13px] text-[var(--muted)]">
                {B.priceAgreedOn}
                {b.price_agreed_at ? ` · ${fmtDateTime(b.price_agreed_at, locale)}` : ""}
              </p>
            )}
            {/* The provider sees their take-home after commission. */}
            {isProvider && b.provider_net != null && (b.cancellation_fee ?? 0) === 0 && (
              <div className="mt-2 border-t border-[var(--border)] pt-2">
                <div className="flex items-center">
                  <span className="flex-1 text-[13px] text-[var(--muted)]">{B.youReceive}</span>
                  <span className="text-base font-extrabold text-[var(--green)]">{fmtMoney(b.provider_net, b.currency, locale)}</span>
                </div>
                <p className="text-xs text-[var(--muted)]">{B.commissionNote(Math.round((b.commission_rate ?? 0.2) * 100))}</p>
              </div>
            )}
            {(inEscrow || b.is_paid || (b.has_my_review && b.status === "completed")) && (
              <div className="mt-2 flex flex-wrap gap-2">
                {inEscrow && chip("lock", B.inEscrow, "var(--accent-soft)", "var(--amber)")}
                {b.is_paid && chip("checkCircle", B.released, "var(--green-soft)", "var(--green)")}
                {b.has_my_review && b.status === "completed" && chip("star", B.reviewed, "var(--accent-soft)", "var(--amber)")}
              </div>
            )}
            {b.proposed_scheduled_for && b.final_price == null && negotiable && (
              <div className="mt-2 flex items-center gap-1.5 text-[13px] font-bold text-[var(--amber)]">
                <Icon name="calendar" size={15} />
                {B.proposedNewTime}: {fmtDateTime(b.proposed_scheduled_for, locale)}
              </div>
            )}
            {/* Agree / counter until both sides lock the price. */}
            {!agreed && b.final_price == null && negotiable && (isCustomer || isProvider) && (
              <div className="mt-2 space-y-2">
                {proposedByMe && <p className="text-[13px] text-[var(--muted)]">{B.waitingForTheirAgreement}</p>}
                <div className="flex gap-2">
                  {!proposedByMe && b.quoted_price != null && b.price_proposed_by != null && (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => run(() => agreePriceAction(b.id))}
                      className="btn btn-primary flex-1 justify-center disabled:opacity-50"
                    >
                      <Icon name="check" size={18} />
                      {B.agreeToPrice}
                    </button>
                  )}
                  <button type="button" onClick={() => setPanel("propose")} className="btn btn-outline flex-1 justify-center">
                    <Icon name="swap" size={18} />
                    {b.quoted_price != null ? B.counterOffer : B.proposePrice}
                  </button>
                </div>
                <p className="text-xs text-[var(--muted)]">{B.negotiationExplainer}</p>
              </div>
            )}
          </Card>
        )}

        <Card className="p-4">
          <SectionHeader title={isOrder ? B.orderDetails : B.jobDetails} />
          {cat && <InfoRow icon="grid" label={B.category} value={cat} />}
          {b.quantity != null && <InfoRow icon="cube" label={B.quantity} value={n(b.quantity)} />}
          {b.unit_price != null && <InfoRow icon="tag" label={B.unitPrice} value={fmtMoney(b.unit_price, b.currency, locale)} />}
          {b.farm && <InfoRow icon="map" label={B.farm} value={b.farm.name} />}
          {b.farm?.size_hectares != null && <InfoRow icon="expand" label={B.farmSize} value={`${n(b.farm.size_hectares)} ${B.ha}`} />}
          {isOrder && b.delivery_method && (
            <InfoRow
              icon={b.delivery_method === "pickup" ? "walk" : "car"}
              label={B.delivery}
              value={b.delivery_method === "pickup" ? B.deliveryPickup : B.deliverySeller}
            />
          )}
          {isOrder && b.delivery_method === "seller_delivery" && b.delivery_fee != null && (
            <InfoRow icon="cash" label={B.deliveryFee} value={fmtMoney(b.delivery_fee, b.currency, locale)} />
          )}
          {(b.cancellation_fee ?? 0) > 0 && (
            <InfoRow icon="alert" label={B.cancellationFee} value={fmtMoney(b.cancellation_fee, b.currency, locale)} />
          )}
          {b.location?.address && <InfoRow icon="pin" label={B.address} value={b.location.address} />}
          {!isOrder && <InfoRow icon="calendar" label={B.scheduled} value={fmtDateTime(b.scheduled_for, locale)} />}
          {isCustomer && !terminal && b.status !== "pending" && b.status !== "in_progress" && b.cancellable_until && (
            <InfoRow icon="alarm" label={B.freeCancelUntil} value={fmtDateTime(b.cancellable_until, locale)} />
          )}
          {b.estimated_hectares != null && <InfoRow icon="resize" label={B.estSize} value={`${n(b.estimated_hectares)} ${B.ha}`} />}
          {b.estimated_hours != null && <InfoRow icon="time" label={B.estHours} value={n(b.estimated_hours)} />}
          {b.actual_hectares != null && <InfoRow icon="check" label={B.actualSize} value={`${n(b.actual_hectares)} ${B.ha}`} />}
          {b.notes && <Note label={B.notes} text={b.notes} />}
          {b.completion_notes && <Note label={B.completionNotes} text={b.completion_notes} />}
          {b.cancellation_reason && <Note label={B.reason} text={b.cancellation_reason} danger />}
        </Card>

        {/* Where the job is: the farm's outline (or its point), else the pin. */}
        {map && <Card className="overflow-hidden p-0">{map}</Card>}

        {b.listing && (
          /* MARKET (disabled): linked to /marketplace/:id; the listing page is parked. */
          <div className="card block p-4">
            <SectionHeader title={B.listing} />
            <div className="flex items-center gap-3">
              <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
                <Icon name="tag" filled size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-bold">{b.listing.title}</div>
                <div className="truncate text-[13px] text-[var(--muted)]">
                  {b.listing.category ? tService(t, b.listing.category.slug, b.listing.category.name) : tListingType(t, b.listing.type)}
                </div>
              </div>
              <Icon name="chevronForward" size={18} className="text-[var(--muted)]" />
            </div>
          </div>
        )}

        {counterparty && (
          <Card className="p-4">
            <SectionHeader title={isCustomer ? B.provider : B.customer} />
            <div className="flex items-center gap-3">
              <Avatar name={counterparty.name} src={counterparty.avatar_url} size={44} />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-bold">{counterparty.name}</div>
                <Stars value={counterparty.rating_avg ?? 0} count={counterparty.rating_count ?? undefined} size={12} />
              </div>
            </div>
            {conversationId != null && (
              <Link href={`/messages/${conversationId}`} className="btn btn-outline mt-3 w-full justify-center">
                <Icon name="chat" size={18} />
                {B.message}
              </Link>
            )}
          </Card>
        )}

        {providerDone && !customerDone && !terminal && (
          <Card className="flex items-center gap-3 p-4">
            <Icon name="hourglass" size={22} className="text-[var(--amber)]" />
            <p className="text-[13px]">{isCustomer ? B.confirmDonePrompt : B.awaitingCustomerConfirm}</p>
          </Card>
        )}

        <Card className="p-4">
          <SectionHeader title={B.timeline} />
          <InfoRow icon="time" label={B.requested} value={fmtDateTime(b.requested_at, locale)} />
          {b.started_at && <InfoRow icon="play" label={B.started} value={fmtDateTime(b.started_at, locale)} />}
          {b.completed_at && <InfoRow icon="flag" label={B.completed} value={fmtDateTime(b.completed_at, locale)} />}
          {b.cancelled_at && <InfoRow icon="close" label={B.cancelledAt} value={fmtDateTime(b.cancelled_at, locale)} />}
        </Card>
      </div>

      {/* Laptop: the actions in the side column. */}
      {actions.length > 0 && (
        <aside className="hidden lg:sticky lg:top-4 lg:block">
          <Card className="p-4">{actionButtons}</Card>
        </aside>
      )}
      {actions.length > 0 && <BottomActionBar>{actionButtons}</BottomActionBar>}

      <Panels
        panel={panel}
        booking={b}
        meId={meId}
        pending={pending}
        error={error}
        onClose={() => {
          setPanel(null);
          setError(null);
        }}
        run={run}
      />
    </div>
  );
}

function Note({ label, text, danger = false }: { label: string; text: string; danger?: boolean }) {
  return (
    <div className="pt-2">
      <div className="text-[13px] text-[var(--muted)]">{label}</div>
      <p className={`mt-0.5 whitespace-pre-wrap text-[15px] ${danger ? "text-[var(--danger)]" : ""}`}>{text}</p>
    </div>
  );
}

const num = (s: string) => {
  const v = Number(s.replace(",", "."));
  return Number.isFinite(v) && s.trim() !== "" ? v : null;
};

/** The action sheets (accept, propose, withdraw, complete, review, pay, cancel). */
/** The action sheets; the tractor job view reuses them (pay, cancel, complete, review). */
export function Panels({
  panel,
  booking: b,
  meId,
  pending,
  error,
  onClose,
  run,
  reviewee = null,
  bank = null,
}: {
  /** A tractor job: our account for a bank transfer. */
  bank?: Bank | null;
  /** A tractor job: whom the review is for (owner or operator). */
  reviewee?: { id: number; name: string } | null;
  panel: Panel | null;
  booking: Booking;
  meId: number;
  pending: boolean;
  error: string | null;
  onClose: () => void;
  run: (f: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => void;
}) {
  const t = useT();
  const B = t.booking;
  const { locale } = useLocale();
  const isOrder = b.kind === "order";
  const tractor = b.kind === "tractor_job";
  const [quote, setQuote] = useState(b.quoted_price != null ? n(b.quoted_price) : "");
  const [price, setPrice] = useState(b.quoted_price != null ? n(b.quoted_price) : "");
  const [reason, setReason] = useState("");
  const [actual, setActual] = useState(
    isOrder ? (b.quantity != null ? n(b.quantity) : "") : b.estimated_hectares != null ? n(b.estimated_hectares) : "",
  );
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [method, setMethod] = useState<"card" | "mobile_money" | "bank_transfer" | "cash">("card");
  // Tractor jobs: cash or a bank transfer to us; cards come later.
  const [tractorMethod, setTractorMethod] = useState<"cash" | "bank_transfer" | null>(null);
  const isFee = b.status === "cancelled" && (b.cancellation_fee ?? 0) > 0;
  const amount = isFee ? b.cancellation_fee ?? 0 : b.total_due ?? b.final_price ?? b.agreed_price ?? b.quoted_price ?? 0;
  const declining = b.provider?.id === meId && b.status === "pending";
  const [now] = useState(() => Date.now());
  const late = b.status !== "pending" && b.agreed_price != null && !!b.cancellable_until && Date.parse(b.cancellable_until) < now;

  const err = error && <p className="mt-3 text-[13px] text-[var(--danger)]">{error}</p>;
  const submit = (label: string, onClick: () => void, icon?: IconName, danger = false) => (
    <button
      type="button"
      disabled={pending}
      onClick={onClick}
      className={`btn mt-4 w-full justify-center disabled:opacity-50 ${danger ? "btn-danger" : "btn-primary"}`}
    >
      {icon && <Icon name={icon} size={18} />}
      {label}
    </button>
  );
  const field = (label: string, value: string, set: (v: string) => void, opts: { area?: boolean; placeholder?: string; numeric?: boolean } = {}) => (
    <label className="mt-3 block">
      <span className="text-[13px] font-semibold">{label}</span>
      {opts.area ? (
        <textarea className="input mt-1.5" rows={3} placeholder={opts.placeholder} value={value} onChange={(e) => set(e.target.value)} />
      ) : (
        <input
          className="input mt-1.5"
          inputMode={opts.numeric ? "decimal" : undefined}
          placeholder={opts.placeholder}
          value={value}
          onChange={(e) => set(e.target.value)}
        />
      )}
    </label>
  );

  return (
    <>
      <Sheet open={panel === "accept"} onClose={onClose} title={isOrder ? B.acceptOrder : B.acceptRequest}>
        <p className="text-[13px] text-[var(--muted)]">{B.setQuoteHint}</p>
        {field(B.quotedPriceAzn, quote, setQuote, { numeric: true })}
        {submit(B.accept, () => run(() => acceptAction(b.id, { quoted_price: num(quote) })), "checkCircle")}
        {err}
      </Sheet>

      <Sheet open={panel === "propose"} onClose={onClose} title={B.proposePriceTitle}>
        <p className="text-[13px] text-[var(--muted)]">{B.proposePriceHint}</p>
        {field(B.priceAzn, price, setPrice, { numeric: true, placeholder: B.finalPricePlaceholder })}
        {submit(B.proposePrice, () => {
          const v = num(price);
          if (!v || v <= 0) return;
          run(() => proposePriceAction(b.id, v));
        }, "swap")}
        {err}
      </Sheet>

      <Sheet open={panel === "withdraw"} onClose={onClose} title={B.withdraw}>
        <p className="text-[13px] text-[var(--muted)]">{B.withdrawHint}</p>
        {field(B.reasonOptional, reason, setReason, { area: true, placeholder: B.reasonPlaceholder })}
        {submit(B.withdraw, () => run(() => withdrawAction(b.id, reason.trim() || undefined)), "logout", true)}
        {err}
      </Sheet>

      <Sheet open={panel === "complete"} onClose={onClose} title={isOrder ? B.fulfillOrder : tractor ? t.simple.howManyHa : B.completeAndInvoice}>
        {/* A tractor job is billed on the hectares entered here, not a fixed sum. */}
        {tractor && <p className="text-[13px] text-[var(--muted)]">{t.tractorJob.capHint}</p>}
        {b.agreed_price != null && !tractor && (
          <div className="rounded-[14px] bg-[var(--border-soft)] p-3">
            <div className="text-[13px] text-[var(--muted)]">{B.agreedPrice}</div>
            <div className="text-xl font-extrabold">{fmtMoney(b.agreed_price, b.currency, locale)}</div>
            <p className="text-xs text-[var(--muted)]">{B.priceLockedHint}</p>
          </div>
        )}
        {field(isOrder ? B.quantitySupplied : B.actualHectares, actual, setActual, { numeric: true })}
        {field(B.completionNotes, notes, setNotes, { area: true, placeholder: t.common.optional })}
        {submit(isOrder ? B.markFulfilled : tractor ? t.simple.finished : B.markCompleted, () =>
          run(() =>
            completeAction(b.id, {
              ...(isOrder ? { quantity: num(actual) } : { actual_hectares: num(actual) }),
              completion_notes: notes.trim() || null,
            }),
          ), "checkDone")}
        {err}
      </Sheet>

      <Sheet open={panel === "review"} onClose={onClose} title={reviewee ? t.tractorJob.reviewPerson(reviewee.name) : B.leaveReviewTitle}>
        <div className="flex justify-center gap-2 py-2">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" aria-label={String(i)} onClick={() => setRating(i)} className="p-1 text-[var(--star)]">
              <Icon name="star" filled={i <= rating} size={34} />
            </button>
          ))}
        </div>
        {field(B.comment, comment, setComment, { area: true, placeholder: B.commentPlaceholder })}
        {submit(B.submitReview, () => {
          if (!rating) return;
          run(() => reviewBookingAction(b.id, { rating, comment: comment.trim() || undefined, reviewee_id: reviewee?.id }));
        })}
        {err}
      </Sheet>

      <Sheet open={panel === "pay"} onClose={onClose} title={`${tractor ? t.tractorPay.pay : B.pay} ${fmtMoney(amount, b.currency, locale)}`}>
        {tractor ? (
          <TractorPay
            fee={isFee}
            method={tractorMethod}
            setMethod={setTractorMethod}
            bank={bank}
            amount={amount}
            currency={b.currency}
            reference={b.reference}
          />
        ) : (
          <>
            {!isFee && <p className="text-[13px] text-[var(--muted)]">{B.escrowNote}</p>}
            <p className="mt-2 text-[13px] text-[var(--muted)]">{B.choosePaymentMethod}</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(
                [
                  ["card", B.methodCard, "card"],
                  ["mobile_money", B.methodMobile, "phone"],
                  ["bank_transfer", B.methodBank, "business"],
                  ["cash", B.methodCash, "cash"],
                ] as const
              ).map(([m, label, icon]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`flex items-center gap-2 rounded-[14px] border px-3 py-3 text-sm font-semibold ${
                    method === m ? "border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]" : "border-[var(--border)]"
                  }`}
                >
                  <Icon name={icon} size={18} />
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
        {/* A transfer needs our account on file; without it the sheet says to contact us. */}
        {(!tractor || (tractorMethod && (tractorMethod === "cash" || bank?.bank_iban))) &&
          submit(
            !tractor
              ? `${B.pay} ${fmtMoney(amount, b.currency, locale)}`
              : tractorMethod === "cash"
                ? t.tractorPay.cashButton
                : t.tractorPay.bankButton,
            () =>
              run(async () => {
                const r = await payBookingAction(b.id, {
                  amount,
                  method: tractor ? tractorMethod! : method,
                  currency: b.currency ?? undefined,
                });
                // Redirect rail: hand the buyer to the hosted bank page.
                if (r.ok && r.checkoutUrl) window.location.href = r.checkoutUrl;
                return r;
              }),
            tractor ? "checkCircle" : "lock",
          )}
        {err}
      </Sheet>

      <Sheet open={panel === "cancel"} onClose={onClose} title={declining ? B.declineRequest : B.cancel}>
        <p className="text-[13px] text-[var(--muted)]">{declining ? B.declineReasonHint : tractor ? t.simple.cancelJobHint : B.cancelHint}</p>
        {!declining && b.cancellable_until && b.status !== "pending" && (
          late ? (
            <div className="mt-3 rounded-[14px] bg-[var(--danger-soft)] p-3 text-[13px] font-semibold text-[var(--red)]">
              {B.lateCancelWarning}
            </div>
          ) : (
            <p className="mt-2 text-xs text-[var(--muted)]">
              {B.freeCancelUntil}: {fmtDateTime(b.cancellable_until, locale)}
            </p>
          )
        )}
        {submit(declining ? B.decline : B.cancel, () =>
          run(() => (declining ? declineAction(b.id) : cancelBookingAction(b.id))), "closeCircle", true)}
        {err}
      </Sheet>
    </>
  );
}

/**
 * How a farmer pays for a tractor job (FLOWS.md "Traktor işi" → Money): cash
 * to the owner after the work, or a bank transfer to our account (an admin
 * confirms it). Card and Ferma kartı are shown as "Tezliklə". Our own option
 * cards, not native radios. A late-cancel fee is not paid in cash.
 */
function TractorPay({
  fee,
  method,
  setMethod,
  bank,
  amount,
  currency,
  reference,
}: {
  fee: boolean;
  method: "cash" | "bank_transfer" | null;
  setMethod: (m: "cash" | "bank_transfer") => void;
  bank: Bank | null;
  amount: number;
  currency: string | null;
  reference: string;
}) {
  const t = useT();
  const p = t.tractorPay;
  const options: { id: "cash" | "bank_transfer" | "card" | "ferma"; label: string; sub: string; icon: IconName; soon?: boolean }[] = [
    ...(fee ? [] : [{ id: "cash" as const, label: p.cash, sub: p.cashSub, icon: "cash" as IconName }]),
    { id: "bank_transfer", label: p.bank, sub: p.bankSub, icon: "business" },
    { id: "card", label: p.card, sub: p.soon, icon: "card", soon: true },
    { id: "ferma", label: p.fermaCard, sub: p.soon, icon: "leaf", soon: true },
  ];
  return (
    <div>
      <div role="radiogroup" aria-label={p.choose} className="grid gap-2">
        {options.map((o) => {
          const on = method === o.id;
          return (
            <button
              key={o.id}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={o.soon}
              onClick={() => !o.soon && setMethod(o.id as "cash" | "bank_transfer")}
              className={`flex min-h-[56px] items-center gap-3 rounded-[14px] border px-3 py-2.5 text-left ${
                on ? "border-[var(--primary)] bg-[var(--primary-soft)]" : "border-[var(--border)]"
              } ${o.soon ? "cursor-not-allowed opacity-55" : ""}`}
            >
              <Icon name={o.icon} size={22} className={on ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
              <span className="min-w-0 flex-1">
                <span className={`block text-sm font-bold ${on ? "text-[var(--primary)]" : ""}`}>{o.label}</span>
                <span className="block text-xs text-[var(--muted)]">{o.sub}</span>
              </span>
              {o.soon ? (
                <span className="badge badge-gray shrink-0">{p.soon}</span>
              ) : (
                <Icon name={on ? "radioOn" : "radioOff"} size={22} className={on ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
              )}
            </button>
          );
        })}
      </div>
      {method === "cash" && <p className="mt-3 text-[13px] text-[var(--muted)]">{p.cashHint}</p>}
      {method === "bank_transfer" && (
        <div className="mt-3 space-y-2">
          <p className="text-[13px] text-[var(--muted)]">{p.bankHint}</p>
          <BankDetails bank={bank} amount={amount} currency={currency} reference={reference} />
        </div>
      )}
    </div>
  );
}

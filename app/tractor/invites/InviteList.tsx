"use client";
// OFFERS (disabled): unused since 21 Oct 2026 (the owner who takes a job drives it).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { BottomActionBar } from "@/components/BottomActionBar";
import { PhotoHeader, PhotoSheet } from "@/components/PhotoHeader";
import { Card, Icon, Tag } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { PHOTOS, workPhoto } from "@/lib/photos";
import type { OperatorInvite } from "@/lib/api-types";
import { shortRange, tractorLabel, trimNum } from "@/lib/tractor";
import { respondInviteAction } from "../actions";

/**
 * An operator's invites (operator_hire.dart InvitesScreen), E · Tarla. One live
 * invite opens as the photo screen (who is asking, what it pays, accept or
 * decline); several stay a list of compact cards with the same two actions.
 */
export function InviteList({ invites, cardsOnly = false }: { invites: OperatorInvite[]; /** On Əsas: compact cards, no photo screen. */ cardsOnly?: boolean }) {
  const live = invites.filter((i) => i.status === "pending");
  const hero = !cardsOnly && live.length === 1 ? live[0] : null;
  const rest = hero ? invites.filter((i) => i.id !== hero.id) : invites;
  return (
    <div className="space-y-3">
      {hero && <InviteHero invite={hero} />}
      {rest.map((i) => (
        <InviteCard key={i.id} invite={i} />
      ))}
    </div>
  );
}

function useRespond(i: OperatorInvite) {
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  function respond(action: "accept" | "decline") {
    setBusy(action);
    setError(null);
    start(async () => {
      const r = await respondInviteAction(i.booking_id, i.id, action);
      setBusy(null);
      if (!r.ok) return setError(r.message);
      if (action === "accept") router.push(`/bookings/${i.booking_id}`);
      else router.refresh();
    });
  }
  return { busy, error, respond };
}

/** Whole hours until the invite lapses (null without a deadline). */
function hoursLeft(iso: string | null): number | null {
  if (!iso) return null;
  return Math.max(0, Math.floor((new Date(iso).getTime() - Date.now()) / 3600000));
}

function InviteHero({ invite: i }: { invite: OperatorInvite }) {
  const t = useT();
  const j = t.tractorJob;
  const z = t.tarla;
  const { locale } = useLocale();
  const { busy, error, respond } = useRespond(i);
  const job = i.job;
  const service = tService(t, job.category?.slug, job.category?.name);
  const left = hoursLeft(i.expires_at);
  const rows: [string, string][] = [
    ...(job.tractor ? [[j.tractor, tractorLabel(job.tractor)] as [string, string]] : []),
    [z.fieldRow, [job.place, i.distance_km != null ? j.distance(trimNum(i.distance_km)) : null].filter(Boolean).join(" · ") || "–"],
    ...(i.owner
      ? [[z.ownerRow, [i.owner.name, i.owner.rating_count > 0 ? `★ ${i.owner.rating_avg.toFixed(1)}` : null].filter(Boolean).join(" · ")] as [string, string]]
      : []),
  ];
  const actions = (
    <div className="flex gap-2.5">
      <button type="button" disabled={busy != null} onClick={() => respond("decline")} className="btn btn-outline btn-lg flex-1 disabled:opacity-50">
        {j.decline}
      </button>
      <button type="button" disabled={busy != null} onClick={() => respond("accept")} className="btn btn-primary btn-lg flex-[1.6] disabled:opacity-50">
        {j.accept}
      </button>
    </div>
  );

  return (
    <div>
      <PhotoHeader
        src={PHOTOS.plough}
        alt={service}
        height={380}
        lgHeight={260}
        corner={
          left != null ? (
            <span className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-white/30 bg-[rgba(20,24,14,0.45)] px-3 text-[13px] font-semibold text-white backdrop-blur-sm">
              <Icon name="time" size={15} />
              {z.hoursLeft(left)}
            </span>
          ) : undefined
        }
        eyebrow={i.owner ? z.callsYou(i.owner.name) : undefined}
        title={`${service}, ${z.hectaresTitle(trimNum(job.hectares))}`}
        subtitle={[shortRange(job.start_date, job.end_date, locale), job.place].filter(Boolean).join(" · ")}
      />
      <PhotoSheet>
        <div className="space-y-3">
          <div className="card flex items-end gap-3 px-[18px] py-4">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-bold text-[var(--muted)]">{z.earnings}</div>
              <div className="display text-[44px] leading-none">{trimNum(i.total_pay)} ₼</div>
              <div className="mt-1 text-[13px] text-[var(--muted)]">{z.rateTimesHa(trimNum(i.rate_per_ha), trimNum(job.hectares))}</div>
            </div>
            <Tag tone="ok" icon="shield">
              {z.moneyProtected}
            </Tag>
          </div>
          <Card className="divide-soft">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                <span className="text-[var(--muted)]">{k}</span>
                <span className="truncate text-right font-bold">{v}</span>
              </div>
            ))}
          </Card>
          <p className="flex items-start gap-2 px-1 text-[13px] text-[var(--subtle)]">
            <Icon name="call" size={16} className="mt-px shrink-0 text-[var(--muted)]" />
            {z.phoneNote}
          </p>
          {i.expires_at && <p className="px-1 text-xs text-[var(--muted)]">{j.inviteExpires(fmtDateTime(i.expires_at, locale))}</p>}
          {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
          <div className="hidden pt-1 lg:block">{actions}</div>
          <BottomActionBar>{actions}</BottomActionBar>
        </div>
      </PhotoSheet>
    </div>
  );
}

function InviteCard({ invite: i }: { invite: OperatorInvite }) {
  const t = useT();
  const j = t.tractorJob;
  const z = t.tarla;
  const { locale } = useLocale();
  const { busy, error, respond } = useRespond(i);
  const live = i.status === "pending";
  const job = i.job;
  const left = live ? hoursLeft(i.expires_at) : null;

  const body = (
    <Card className="space-y-2.5 p-3">
      <div className="flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={workPhoto(job.category?.slug)} alt="" className="h-16 w-16 shrink-0 rounded-[14px] object-cover" />
        <div className="min-w-0 flex-1 space-y-[3px]">
          <div className="flex items-baseline justify-between gap-2">
            <div className="truncate text-[15px] font-extrabold">
              {tService(t, job.category?.slug, job.category?.name)}, {trimNum(job.hectares)} ha
            </div>
            <div className="display shrink-0 text-lg">{trimNum(i.total_pay)} ₼</div>
          </div>
          <div className="truncate text-xs text-[var(--muted)]">
            {[i.owner?.name, shortRange(job.start_date, job.end_date, locale), job.place].filter(Boolean).join(" · ")}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {live ? (
              <>
                <Tag>{j.perHa(trimNum(i.rate_per_ha))}</Tag>
                {left != null && (
                  <Tag tone="warn" icon="time">
                    {z.hoursLeft(left)}
                  </Tag>
                )}
              </>
            ) : (
              <Tag tone={i.status === "accepted" ? "ok" : "neutral"}>{j.inviteStatus[i.status] ?? i.status}</Tag>
            )}
          </div>
        </div>
      </div>
      {live && (
        <div className="flex gap-2">
          <button type="button" disabled={busy != null} onClick={() => respond("decline")} className="btn btn-outline btn-sm flex-1 disabled:opacity-50">
            {j.decline}
          </button>
          <button type="button" disabled={busy != null} onClick={() => respond("accept")} className="btn btn-primary btn-sm flex-1 disabled:opacity-50">
            {j.accept}
          </button>
        </div>
      )}
      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
    </Card>
  );

  return i.status === "accepted" ? (
    <Link href={`/bookings/${i.booking_id}`} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

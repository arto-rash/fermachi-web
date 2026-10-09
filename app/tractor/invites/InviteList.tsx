"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Badge, Card } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { OperatorInvite } from "@/lib/api-types";
import { dateRange, tractorLabel, trimNum } from "@/lib/tractor";
import { respondInviteAction } from "../actions";

export function InviteList({ invites }: { invites: OperatorInvite[] }) {
  return (
    <div className="space-y-3">
      {invites.map((i) => (
        <InviteCard key={i.id} invite={i} />
      ))}
    </div>
  );
}

function InviteCard({ invite: i }: { invite: OperatorInvite }) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const router = useRouter();
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const live = i.status === "pending";
  const job = i.job;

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

  const body = (
    <Card className="space-y-1 p-4">
      <div className="flex items-start gap-2">
        <div className="flex-1 text-[16px] font-extrabold">{tService(t, job.category?.slug, job.category?.name)}</div>
        {live ? (
          <span className="font-extrabold text-[var(--primary)]">{j.perHa(trimNum(i.rate_per_ha))}</span>
        ) : (
          <Badge tone={i.status === "accepted" ? "green" : "gray"}>{j.inviteStatus[i.status] ?? i.status}</Badge>
        )}
      </div>
      <div className="text-sm text-[var(--muted)]">
        {[
          `${trimNum(job.hectares)} ${t.common.hectares}`,
          dateRange(job.start_date, job.end_date, locale),
          i.distance_km != null ? j.distance(trimNum(i.distance_km)) : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </div>
      {job.place && <div className="text-sm text-[var(--muted)]">{job.place}</div>}
      {job.tractor && <div className="text-sm text-[var(--muted)]">{tractorLabel(job.tractor)}</div>}
      {i.owner && (
        <div className="text-sm text-[var(--muted)]">
          {j.owner}: {i.owner.name}
        </div>
      )}
      <div className="pt-1 font-bold">{j.payTotal(trimNum(i.total_pay))}</div>
      {live && (
        <>
          <div className="text-sm text-[var(--muted)]">{j.inviteExpires(fmtDateTime(i.expires_at, locale))}</div>
          <div className="flex gap-2 pt-2">
            <button type="button" disabled={busy != null} onClick={() => respond("decline")} className="btn btn-outline flex-1 justify-center disabled:opacity-50">
              {j.decline}
            </button>
            <button type="button" disabled={busy != null} onClick={() => respond("accept")} className="btn btn-primary flex-1 justify-center disabled:opacity-50">
              {j.accept}
            </button>
          </div>
        </>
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

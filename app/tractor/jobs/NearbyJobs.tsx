"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Empty, Tag } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Booking, TractorService } from "@/lib/api-types";
import { shortRange, trimNum } from "@/lib/tractor";
import { workPhoto } from "@/lib/photos";
import { TakeJob } from "./TakeJob";

/**
 * Every open job, the ones I can take first, then nearest: the first one
 * large, the rest as rows. A job my tractor can take has "Qəbul et" (first
 * come, first served); any other says why, with WhatsApp to ask us.
 * `embedded` (on Əsas) drops the page heading and shows at most `limit`.
 * OFFERS (disabled): each card opened a filled-in OfferSheet.
 */
export function NearbyJobs({
  jobs: all,
  works,
  whatsapp,
  embedded = false,
  limit,
}: {
  jobs: Booking[];
  works: TractorService[];
  /** Kept for the page's ?work= link; the filter row is gone (KISS). */
  work?: number | null;
  /** The support WhatsApp number (admin contact settings). */
  whatsapp?: string | null;
  embedded?: boolean;
  limit?: number;
}) {
  const jobs = limit ? all.slice(0, limit) : all;
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const z = t.tarla;
  /** The farmer's fixed price for the whole job (else the typical one, for older jobs). */
  const total = (b: Booking) => {
    if (b.offered_total != null) return b.offered_total;
    const ref = works.find((s) => s.category_id === b.category?.id)?.reference_price_per_ha ?? null;
    return ref != null && b.estimated_hectares ? ref * b.estimated_hectares : null;
  };

  const photoOf = (b: Booking) => workPhoto(b.category?.slug, works.find((s) => s.category_id === b.category?.id)?.image_url);
  // Read once per mount: a job posted in the last 48 hours is "Yeni".
  const [now] = useState(() => Date.now());
  const isNew = (b: Booking) => now - new Date(b.requested_at).getTime() < 48 * 3600 * 1000;

  const where = (b: Booking) => [b.farm?.region_label ?? b.location?.region_label ?? null, shortRange(b.window_start, b.window_end, locale)].filter(Boolean).join(" · ");
  const [first, ...rest] = jobs;

  return (
    <div className="space-y-3">
      {!embedded && (
        <div>
          <div className="eyebrow text-[var(--green)]">{z.ownerEyebrow}</div>
          <h2 className="display mt-0.5 text-[32px]">{j.nearbyTitle}</h2>
          <p className="mt-0.5 text-sm text-[var(--muted)]">{t.simple.openJobsSub(all.length)}</p>
        </div>
      )}

      {!first ? (
        <Empty icon="leaf" title={j.nearbyEmpty} />
      ) : (
        <div className="grid gap-3 min-[900px]:grid-cols-2 min-[900px]:items-start">
          {/* The nearest job, large: the work's photo, the money, the offer. */}
          <div className="card overflow-hidden min-[900px]:row-span-3">
            <div className="relative h-[120px] bg-[var(--auth-green)] lg:h-[160px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoOf(first)} alt="" className="absolute inset-0 h-full w-full object-cover" />
              {first.distance_km != null && (
                <Tag tone="glass" icon="pin" className="absolute left-2.5 top-2.5 backdrop-blur-sm">
                  {j.distance(trimNum(first.distance_km))}
                </Tag>
              )}
              {isNew(first) && (
                <Tag tone="accent" className="absolute right-2.5 top-2.5">
                  {z.isNew}
                </Tag>
              )}
            </div>
            <div className="px-4 pb-4 pt-3.5">
              <div className="flex items-baseline justify-between gap-3">
                <div className="truncate text-[17px] font-extrabold">
                  {tService(t, first.category?.slug, first.category?.name)}, {trimNum(first.estimated_hectares)} ha
                </div>
                {total(first) != null && <div className="display shrink-0 text-xl">{trimNum(total(first))} ₼</div>}
              </div>
              <div className="mt-0.5 text-[13px] text-[var(--muted)]">{where(first)}</div>
              <div className="mt-3.5 flex items-start gap-2.5">
                <TakeJob job={first} whatsapp={whatsapp} big />
                <Link href={`/bookings/${first.id}`} className="btn btn-outline shrink-0">
                  {z.details}
                </Link>
              </div>
            </div>
          </div>
          {rest.map((b) => (
            <div key={b.id} className="card flex items-center gap-3 p-3">
              <Link href={`/bookings/${b.id}`} className="shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoOf(b)} alt="" className="h-16 w-16 rounded-[14px] object-cover" />
              </Link>
              <div className="min-w-0 flex-1 space-y-[3px]">
                <div className="flex items-baseline justify-between gap-2">
                  <Link href={`/bookings/${b.id}`} className="truncate text-[15px] font-extrabold hover:underline">
                    {tService(t, b.category?.slug, b.category?.name)}, {trimNum(b.estimated_hectares)} ha
                  </Link>
                  {b.distance_km != null && <span className="shrink-0 text-xs font-bold text-[var(--muted)]">{j.distance(trimNum(b.distance_km))}</span>}
                </div>
                <div className="truncate text-xs text-[var(--muted)]">{where(b)}</div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {total(b) != null ? <span className="text-sm font-extrabold">{trimNum(total(b))} ₼</span> : <span />}
                  {b.can_take && (
                    <span className="ml-auto">
                      <TakeJob job={b} />
                    </span>
                  )}
                </div>
                {!b.can_take && <TakeJob job={b} whatsapp={whatsapp} />}
              </div>
            </div>
          ))}
        </div>
      )}

    </div>
  );
}

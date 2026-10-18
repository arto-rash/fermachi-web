"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Empty, Tag } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Booking, TractorService } from "@/lib/api-types";
import { shortRange, trimNum } from "@/lib/tractor";
import { workPhoto } from "@/lib/photos";
import { OfferSheet } from "./OfferSheet";

/**
 * Open jobs an owner's tractors can do, nearest first: the first one large,
 * the rest as rows, each with one "Təklif göndər" that opens a filled-in offer.
 * `embedded` (on Əsas) drops the page heading and shows at most `limit`.
 */
export function NearbyJobs({
  jobs: all,
  works,
  canDrive,
  drivesSelf,
  embedded = false,
  limit,
}: {
  jobs: Booking[];
  works: TractorService[];
  /** Kept for the page's ?work= link; the filter row is gone (KISS). */
  work?: number | null;
  canDrive: boolean;
  drivesSelf: boolean;
  embedded?: boolean;
  limit?: number;
}) {
  const jobs = limit ? all.slice(0, limit) : all;
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const [offering, setOffering] = useState<Booking | null>(null);
  const z = t.tarla;
  const reference = (b: Booking) => works.find((s) => s.category_id === b.category?.id)?.reference_price_per_ha ?? null;
  /** What the work brings in at my rate (else the reference price). */
  const estimate = (b: Booking) => {
    const rate = b.matching_equipment?.find((e) => e.rate != null)?.rate ?? reference(b);
    return rate != null && b.estimated_hectares ? Math.round(rate * b.estimated_hectares) : null;
  };

  const photoOf = (b: Booking) => workPhoto(b.category?.slug, works.find((s) => s.category_id === b.category?.id)?.image_url);
  // Read once per mount: a job posted in the last 48 hours is "Yeni".
  const [now] = useState(() => Date.now());
  const isNew = (b: Booking) => now - new Date(b.requested_at).getTime() < 48 * 3600 * 1000;

  const where = (b: Booking) => [b.farm?.region ?? null, shortRange(b.window_start, b.window_end, locale)].filter(Boolean).join(" · ");
  const offerButton = (b: Booking, big = false) => {
    const mine = b.my_offer?.status === "pending" ? b.my_offer : null;
    return mine ? (
      <button type="button" onClick={() => setOffering(b)} className={`btn btn-outline ${big ? "flex-1" : "btn-sm"}`}>
        {j.myOffer(trimNum(mine.price_per_ha))}
      </button>
    ) : (
      <button type="button" onClick={() => setOffering(b)} className={`btn btn-primary ${big ? "flex-1" : "btn-sm"}`}>
        {j.sendOffer}
      </button>
    );
  };
  const [first, ...rest] = jobs;

  return (
    <div className="space-y-3">
      {!embedded && (
        <div>
          <div className="eyebrow text-[var(--green)]">{z.ownerEyebrow}</div>
          <h2 className="display mt-0.5 text-[32px]">{j.nearbyTitle}</h2>
          <p className="mt-0.5 text-sm text-[var(--muted)]">{z.nearbySub(all.length)}</p>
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
                {estimate(first) != null && <div className="display shrink-0 text-xl">~{trimNum(estimate(first))} ₼</div>}
              </div>
              <div className="mt-0.5 text-[13px] text-[var(--muted)]">{where(first)}</div>
              {(first.offers_count ?? 0) > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <Tag>{j.offersSoFar(first.offers_count!)}</Tag>
                </div>
              )}
              <div className="mt-3.5 flex gap-2.5">
                {offerButton(first, true)}
                <Link href={`/bookings/${first.id}`} className="btn btn-outline">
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
                  {estimate(b) != null ? <span className="text-sm font-extrabold">~{trimNum(estimate(b))} ₼</span> : <span />}
                  <span className="ml-auto">{offerButton(b)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {offering && (
        <OfferSheet
          key={offering.id}
          job={offering}
          referencePrice={reference(offering)}
          canDrive={canDrive}
          drivesSelf={drivesSelf}
          existing={offering.my_offer?.status === "pending" ? offering.my_offer : null}
          open
          onClose={() => setOffering(null)}
        />
      )}
    </div>
  );
}

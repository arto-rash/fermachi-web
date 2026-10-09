"use client";

import Link from "next/link";
import { useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Badge, Empty, pillClass } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Booking, TractorService } from "@/lib/api-types";
import { dateRange, trimNum } from "@/lib/tractor";
import { OfferSheet } from "./OfferSheet";

export function NearbyJobs({
  jobs,
  works,
  work,
  canDrive,
  drivesSelf,
}: {
  jobs: Booking[];
  works: TractorService[];
  work: number | null;
  canDrive: boolean;
  drivesSelf: boolean;
}) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const [offering, setOffering] = useState<Booking | null>(null);
  const reference = (b: Booking) => works.find((s) => s.category_id === b.category?.id)?.reference_price_per_ha ?? null;

  return (
    <div className="space-y-3">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:flex-wrap min-[600px]:px-0">
        <Link href="/tractor/jobs" className={pillClass(work == null)}>
          {j.allServices}
        </Link>
        {works.map((s) => (
          <Link key={s.id} href={`/tractor/jobs?work=${s.category_id}`} className={pillClass(work === s.category_id)}>
            {tService(t, s.slug, s.name)}
          </Link>
        ))}
      </div>

      {jobs.length === 0 ? (
        <Empty icon="leaf" title={j.nearbyEmpty} />
      ) : (
        <div className="grid gap-3 min-[900px]:grid-cols-2">
          {jobs.map((b) => {
            const rate = b.matching_equipment?.find((e) => e.rate != null)?.rate ?? null;
            const mine = b.my_offer?.status === "pending" ? b.my_offer : null;
            return (
              <div key={b.id} className="card space-y-1 p-4">
                <div className="flex items-start gap-2">
                  <Link href={`/bookings/${b.id}`} className="flex-1 text-[16px] font-extrabold hover:underline">
                    {tService(t, b.category?.slug, b.category?.name)}
                  </Link>
                  <span className="text-sm text-[var(--muted)]">{j.distance(trimNum(b.distance_km))}</span>
                </div>
                <div className="text-sm text-[var(--muted)]">
                  {trimNum(b.estimated_hectares)} {t.common.hectares} · {dateRange(b.window_start, b.window_end, locale)}
                </div>
                {(b.price_min_per_ha != null || b.price_max_per_ha != null) && (
                  <div className="text-sm text-[var(--muted)]">{j.farmerRange(trimNum(b.price_min_per_ha ?? 0), trimNum(b.price_max_per_ha ?? 0))}</div>
                )}
                {rate != null && <div className="text-sm text-[var(--muted)]">{j.myRate(trimNum(rate))}</div>}
                <div className="flex items-center gap-2 pt-2">
                  {(b.offers_count ?? 0) > 0 && <span className="text-sm text-[var(--muted)]">{j.offersSoFar(b.offers_count!)}</span>}
                  <span className="flex-1" />
                  {mine ? (
                    <button type="button" onClick={() => setOffering(b)}>
                      <Badge tone="green">{j.myOffer(trimNum(mine.price_per_ha))}</Badge>
                    </button>
                  ) : (
                    <button type="button" onClick={() => setOffering(b)} className="btn btn-primary btn-sm">
                      {j.sendOffer}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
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

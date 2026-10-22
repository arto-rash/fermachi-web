"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLocale, useT } from "@/components/LocaleProvider";
import { SearchSelect } from "@/components/SearchSelect";
import { Empty, Tag } from "@/components/ui";
import { tService } from "@/lib/i18n";
import type { Booking, TractorService } from "@/lib/api-types";
import { fmtMoney } from "@/lib/format";
import { shortRange, trimNum } from "@/lib/tractor";
import { workPhoto } from "@/lib/photos";
import { TakeJob } from "./TakeJob";

/**
 * Every open job, the ones I can take first, then nearest. A job my tractor
 * can take has "Qəbul et" (first come, first served); any other says why,
 * with WhatsApp to ask us.
 * - The İşlər page: one row with the count and a work dropdown, then each job
 *   as a photo card (the app's layout).
 * - `embedded` (on Əsas): compact rows, at most `limit`, no header.
 * OFFERS (disabled): each card opened a filled-in OfferSheet.
 */
export function NearbyJobs({
  jobs: all,
  works,
  work,
  whatsapp,
  embedded = false,
  limit,
}: {
  jobs: Booking[];
  works: TractorService[];
  /** The work to start the dropdown on (the page's ?work= link). */
  work?: number | null;
  /** The support WhatsApp number (admin contact settings). */
  whatsapp?: string | null;
  embedded?: boolean;
  limit?: number;
}) {
  const t = useT();
  const j = t.tractorJob;
  const { locale } = useLocale();
  const z = t.tarla;
  const [filter, setFilter] = useState(work ? String(work) : "");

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
  const name = (b: Booking) => `${tService(t, b.category?.slug, b.category?.name)}, ${trimNum(b.estimated_hectares)} ha`;

  // The works the open jobs ask for, for the dropdown.
  const allLabel = t.common.seeAll;
  const options = useMemo(() => {
    const seen = new Map<string, string>();
    for (const b of all) if (b.category) seen.set(String(b.category.id), tService(t, b.category.slug, b.category.name));
    return [{ value: "", label: allLabel }, ...[...seen].map(([value, label]) => ({ value, label }))];
  }, [all, t, allLabel]);
  const shown = (filter ? all.filter((b) => String(b.category?.id) === filter) : all).slice(0, limit ?? Infinity);

  if (embedded) {
    return (
      <div className="grid gap-3 lg:grid-cols-2">
        {shown.map((b) => (
          <div key={b.id} className="card flex items-center gap-3 p-3">
            <Link href={`/bookings/${b.id}`} className="shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photoOf(b)} alt="" className="h-16 w-16 rounded-[14px] object-cover" />
            </Link>
            <div className="min-w-0 flex-1 space-y-[3px]">
              <div className="flex items-baseline justify-between gap-2">
                <Link href={`/bookings/${b.id}`} className="truncate text-[15px] font-extrabold hover:underline">
                  {name(b)}
                </Link>
                {b.distance_km != null && <span className="shrink-0 text-xs font-bold text-[var(--muted)]">{j.distance(trimNum(b.distance_km))}</span>}
              </div>
              <div className="truncate text-xs text-[var(--muted)]">
                {[where(b), total(b) != null ? fmtMoney(total(b)) : null].filter(Boolean).join(" · ")}
              </div>
              <TakeJob job={b} whatsapp={whatsapp} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--muted)]">{t.simple.openJobsN(shown.length)}</p>
        {options.length > 1 && (
          <div className="w-[190px] shrink-0">
            <SearchSelect value={filter} onChange={setFilter} options={options} ariaLabel={j.allWorks} />
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <Empty icon="leaf" title={j.nearbyEmpty} />
      ) : (
        <div className="grid gap-3 min-[900px]:grid-cols-2 min-[900px]:items-start">
          {shown.map((b) => (
            <div key={b.id} className="card overflow-hidden">
              <Link href={`/bookings/${b.id}`} className="relative block h-[120px] bg-[var(--auth-green)] lg:h-[150px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoOf(b)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                {b.distance_km != null && (
                  <Tag tone="glass" icon="pin" className="absolute left-2.5 top-2.5 backdrop-blur-sm">
                    {j.distance(trimNum(b.distance_km))}
                  </Tag>
                )}
                {isNew(b) && (
                  <Tag tone="accent" className="absolute right-2.5 top-2.5">
                    {z.isNew}
                  </Tag>
                )}
              </Link>
              <div className="px-4 pb-4 pt-3.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div className="truncate text-[17px] font-extrabold">{name(b)}</div>
                  {total(b) != null && <div className="display shrink-0 text-xl">{fmtMoney(total(b))}</div>}
                </div>
                <div className="mt-0.5 text-[13px] text-[var(--muted)]">{where(b)}</div>
                <div className="mt-3.5 flex items-start gap-2.5">
                  <TakeJob job={b} whatsapp={whatsapp} big />
                  <Link href={`/bookings/${b.id}`} className="btn btn-outline shrink-0">
                    {z.details}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

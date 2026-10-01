"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardHeader, StatusBadge, Avatar, Badge } from "@/components/ui";
import { useT } from "@/components/LocaleProvider";
import { fmtDateTime } from "@/lib/format";
import { tListingType, tService, type Locale } from "@/lib/i18n";
import { claimRequestAction } from "./actions";
import type { Booking, Category } from "@/lib/api-types";

export function OpenRequestsFeed({
  requests,
  categories,
  locale,
  near,
  hasHome,
  radiusKm,
  categoryId,
}: {
  requests: Booking[];
  categories: Category[];
  locale: Locale;
  /** Whether the distance-sorted "Near me" mode is active. */
  near: boolean;
  /** Whether the user has a home location (required for "Near me"). */
  hasHome: boolean;
  radiusKm: number;
  categoryId: number | null;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [claimingId, setClaimingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateFilters(next: {
    near?: boolean;
    radius_km?: number;
    category_id?: number | null;
  }) {
    const params = new URLSearchParams();
    const n = next.near === undefined ? near : next.near;
    if (n) {
      params.set("near", "1");
      const r = next.radius_km ?? radiusKm;
      params.set("radius_km", String(r));
    }
    const c = next.category_id === undefined ? categoryId : next.category_id;
    if (c != null) params.set("category_id", String(c));
    const qs = params.toString();
    router.push(qs ? `/requests?${qs}` : "/requests");
  }

  function onClaim(id: number) {
    setError(null);
    setClaimingId(id);
    startTransition(async () => {
      const r = await claimRequestAction(id);
      setClaimingId(null);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      router.push(`/bookings/${r.bookingId}`);
    });
  }

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <span className="block text-xs uppercase tracking-wide text-[var(--muted)] font-medium mb-1.5">
              {t.openRequests.title}
            </span>
            <div className="inline-flex rounded-lg border border-[var(--border)] p-0.5">
              <button
                type="button"
                onClick={() => updateFilters({ near: false })}
                className={`btn btn-sm ${near ? "btn-ghost" : "btn-primary"}`}
              >
                {t.openRequests.allRequests}
              </button>
              <button
                type="button"
                onClick={() => updateFilters({ near: true })}
                disabled={!hasHome}
                title={hasHome ? undefined : t.openRequests.noHomeLocation}
                className={`btn btn-sm ${near ? "btn-primary" : "btn-ghost"} disabled:opacity-50`}
              >
                {t.openRequests.nearMe}
              </button>
            </div>
          </div>
          {near && (
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.openRequests.radiusLabel}
              </span>
              <select
                className="input mt-1.5 w-32"
                value={radiusKm}
                onChange={(e) => updateFilters({ radius_km: Number(e.target.value) })}
              >
                {[10, 25, 50, 100, 250].map((r) => (
                  <option key={r} value={r}>
                    {r} km
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
              {t.openRequests.categoryLabel}
            </span>
            <select
              className="input mt-1.5 w-56"
              value={categoryId ?? ""}
              onChange={(e) =>
                updateFilters({ category_id: e.target.value ? Number(e.target.value) : null })
              }
            >
              <option value="">{t.openRequests.allCategories}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {tService(t, c.slug, c.name)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {!hasHome && (
          <p className="mt-3 text-xs text-[var(--muted)]">{t.openRequests.noHomeLocation}</p>
        )}
      </Card>

      {error && (
        <div className="p-3 rounded-lg bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-xs text-[var(--red)]">
          {error}
        </div>
      )}

      {requests.length === 0 ? (
        <Card className="p-12 text-center">
          <p className="text-sm text-[var(--muted)]">
            {near ? t.openRequests.emptyNearby : t.openRequests.empty}
          </p>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-2 gap-4">
          {requests.map((b) => {
            const isGoods = b.category?.type === "goods";
            return (
              <Card key={b.id}>
                <CardHeader
                  title={tService(t, b.category?.slug, b.category?.name)}
                  subtitle={`${t.openRequests.posted} ${fmtDateTime(b.requested_at, locale)}`}
                  action={
                    b.category ? <Badge tone="blue">{tListingType(t, b.category.type)}</Badge> : undefined
                  }
                />
                <div className="p-5 space-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Avatar name={b.customer.name} color="#1f6b3a" size={28} />
                    <div>
                      <div className="font-medium">{b.customer.name}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {b.location?.address ?? b.customer.region ?? "–"}
                      </div>
                    </div>
                    <div className="flex-1" />
                    {b.distance_km != null && (
                      <div className="text-right">
                        <div className="font-semibold">{b.distance_km.toFixed(1)} km</div>
                        <div className="text-[10px] text-[var(--muted)] uppercase tracking-wide">
                          {t.openRequests.away}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 border-t pt-3">
                    {isGoods ? (
                      <div>
                        <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
                          {t.request.quantity}
                        </div>
                        <div className="font-medium">{b.quantity ?? "–"}</div>
                      </div>
                    ) : (
                      <div>
                        <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
                          {t.common.scheduled}
                        </div>
                        <div className="font-medium">{fmtDateTime(b.scheduled_for, locale)}</div>
                      </div>
                    )}
                    <div>
                      <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
                        {t.common.status}
                      </div>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>

                  {b.notes && (
                    <p className="text-xs text-[var(--muted)] whitespace-pre-wrap border-t pt-3">
                      {b.notes}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onClaim(b.id)}
                      disabled={pending}
                      className="btn btn-primary flex-1 disabled:opacity-50"
                    >
                      {pending && claimingId === b.id
                        ? t.openRequests.claiming
                        : t.openRequests.claim}
                    </button>
                    <Link href={`/bookings/${b.id}`} className="btn btn-outline">
                      {t.openRequests.viewBooking}
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

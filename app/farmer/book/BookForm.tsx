"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, StatusBadge, Badge } from "@/components/ui";
import { MapView } from "@/components/MapView";
import { fmtMoney } from "@/lib/format";
import { useLocale, useT } from "@/components/LocaleProvider";
import { tBillingUnit, tListingType, tService } from "@/lib/i18n";
import { submitBooking } from "./actions";
import type { Category, Farm, Listing, ListingType } from "@/lib/api-types";

const TODAY_PLUS_2 = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().slice(0, 10);
};

export function BookForm({
  farms,
  categories,
  listings,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
}) {
  const t = useT();
  const { locale } = useLocale();
  const [typeFilter, setTypeFilter] = useState<ListingType | "all">("all");
  const [listingId, setListingId] = useState<number | null>(listings[0]?.id ?? null);
  const [farmId, setFarmId] = useState<number>(farms[0]?.id ?? 0);
  const [date, setDate] = useState(TODAY_PLUS_2());
  const [hectares, setHectares] = useState<number>(farms[0]?.size_hectares ?? 1);
  const [hours, setHours] = useState<number>(4);
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const visible = useMemo(
    () => listings.filter((l) => typeFilter === "all" || l.type === typeFilter),
    [listings, typeFilter],
  );
  const listing = useMemo(
    () => listings.find((l) => l.id === listingId) ?? null,
    [listings, listingId],
  );
  const farm = useMemo(() => farms.find((f) => f.id === farmId), [farms, farmId]);

  const isGoods = listing?.type === "goods";

  const estTotal = useMemo(() => {
    if (!listing || listing.price == null) return 0;
    switch (listing.price_unit) {
      case "per_hectare":
        return listing.price * hectares;
      case "per_hour":
        return listing.price * hours;
      case "per_item":
      case "per_kg":
        return listing.price * quantity;
      default:
        return listing.price;
    }
  }, [listing, hectares, hours, quantity]);

  function onSubmit() {
    setError(null);
    if (!listing) {
      setError(t.farmer.book.pickListingFirst);
      return;
    }
    startTransition(async () => {
      const res = await submitBooking(
        isGoods
          ? {
              listing_id: listing.id,
              quantity,
              notes: notes || null,
            }
          : {
              listing_id: listing.id,
              farm_id: farm?.id ?? null,
              scheduled_for: date,
              estimated_hectares: hectares,
              estimated_hours: hours,
              location_lat: farm?.latitude ?? null,
              location_lng: farm?.longitude ?? null,
              location_address: farm?.address ?? null,
              notes: notes || null,
            },
      );
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.push(`/farmer/bookings/${res.bookingId}`);
    });
  }

  const TYPE_FILTERS: (ListingType | "all")[] = ["all", "rental", "service", "goods"];

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4">
      <div className="space-y-4">
        <Card>
          <CardHeader
            title={t.farmer.book.step1}
            subtitle={t.farmer.book.availableHint(visible.length)}
          />
          <div className="px-5 pt-4">
            <div className="flex gap-2 flex-wrap">
              {TYPE_FILTERS.map((tf) => (
                <button
                  type="button"
                  key={tf}
                  onClick={() => setTypeFilter(tf)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    typeFilter === tf
                      ? "border-[var(--primary)] bg-[#eaf2e6] text-[var(--primary)]"
                      : "border-[var(--border)] hover:bg-[#f0f3ec]"
                  }`}
                >
                  {tf === "all" ? t.farmer.book.filterAll : tListingType(t, tf)}
                </button>
              ))}
            </div>
          </div>
          <div className="divide-soft mt-4">
            {visible.map((l) => {
              const isPicked = listingId === l.id;
              const hp = l.attributes?.horsepower;
              return (
                <button
                  type="button"
                  key={l.id}
                  onClick={() => setListingId(l.id)}
                  className={`w-full text-left p-4 flex items-center gap-4 transition-colors ${
                    isPicked ? "bg-[#eaf2e6]" : "hover:bg-[#f6f8f3]"
                  }`}
                >
                  <div className="w-14 h-14 rounded-lg shrink-0 bg-[var(--primary)]" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <div className="font-semibold">{l.title}</div>
                      <Badge tone="blue">{tListingType(t, l.type)}</Badge>
                      <StatusBadge status={l.status} />
                    </div>
                    <div className="text-xs text-[var(--muted)] mt-0.5">
                      {hp ? `${hp as number} HP · ` : ""}
                      {l.category?.name ? `${l.category.name} · ` : ""}
                      {t.farmer.book.ownedBy} {l.provider.name}
                    </div>
                  </div>
                  <div className="text-right text-xs">
                    {l.price != null && (
                      <div className="font-semibold text-sm">
                        {fmtMoney(l.price, l.currency, locale)}
                        {l.price_unit ? ` / ${tBillingUnit(t, l.price_unit)}` : ""}
                      </div>
                    )}
                    {l.type === "goods" && l.quantity_available != null && (
                      <div className="text-[var(--muted)]">
                        {l.quantity_available} {l.unit ?? ""}
                      </div>
                    )}
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 ${
                      isPicked
                        ? "border-[var(--primary)] bg-[var(--primary)]"
                        : "border-[var(--border)]"
                    }`}
                  />
                </button>
              );
            })}
            {visible.length === 0 && (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                {t.farmer.book.noMatches}
              </div>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t.farmer.book.step2} />
          <div className="p-5 space-y-5">
            {isGoods ? (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.quantity}
                    {listing?.unit ? ` (${listing.unit})` : ""}
                  </label>
                  <input
                    type="number"
                    step="1"
                    min={1}
                    max={listing?.quantity_available ?? undefined}
                    className="input mt-1.5"
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.notesForOp}
                  </label>
                  <textarea
                    className="input mt-1.5 min-h-[80px]"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.farmer.book.notesPlaceholder}
                  />
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.field}
                  </label>
                  <select
                    className="input mt-1.5"
                    value={farmId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setFarmId(id);
                      const f = farms.find((x) => x.id === id);
                      if (f) setHectares(f.size_hectares ?? 1);
                    }}
                  >
                    {farms.length === 0 && <option value={0}>—</option>}
                    {farms.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                        {f.size_hectares != null ? ` · ${f.size_hectares} ${t.common.hectares}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.preferredDate}
                  </label>
                  <input
                    type="date"
                    className="input mt-1.5"
                    min={new Date().toISOString().slice(0, 10)}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.estHectares}
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.1}
                    className="input mt-1.5"
                    value={hectares}
                    onChange={(e) => setHectares(parseFloat(e.target.value) || 0)}
                  />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.estHours}
                  </label>
                  <input
                    type="number"
                    step={1}
                    min={1}
                    max={240}
                    className="input mt-1.5"
                    value={hours}
                    onChange={(e) => setHours(parseInt(e.target.value) || 0)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                    {t.farmer.book.notesForOp}
                  </label>
                  <textarea
                    className="input mt-1.5 min-h-[80px]"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t.farmer.book.notesPlaceholder}
                  />
                </div>
              </div>
            )}
          </div>
        </Card>

        {!isGoods && farm && (
          <Card>
            <CardHeader title={t.farmer.book.whereTitle} subtitle={farm.name} />
            <div className="p-3">
              <MapView
                height={220}
                markers={[{ x: 50, y: 50, label: farm.name, tone: "primary", pulse: true }]}
                caption={
                  farm.latitude && farm.longitude
                    ? `lat ${farm.latitude}, lng ${farm.longitude}`
                    : t.common.fieldCoords
                }
              />
            </div>
          </Card>
        )}
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader title={t.farmer.book.step3} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.farmer.book.listing}</span>
              <span className="font-medium text-right">{listing?.title ?? "—"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.common.service}</span>
              <span className="font-medium">
                {tService(t, listing?.category?.slug, listing?.category?.name)}
              </span>
            </div>
            {isGoods ? (
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.farmer.book.quantity}</span>
                <span className="font-medium">
                  {quantity} {listing?.unit ?? ""}
                </span>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">{t.common.field}</span>
                  <span className="font-medium">{farm?.name ?? "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">{t.common.hectares}</span>
                  <span className="font-medium">
                    {hectares} {t.common.hectares}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">{t.farmer.book.preferredDate}</span>
                  <span className="font-medium">{date}</span>
                </div>
              </>
            )}
            <div className="border-t pt-3 mt-3 flex justify-between items-baseline">
              <span className="text-[var(--muted)]">{t.farmer.book.estimatedTotal}</span>
              <span className="text-2xl font-semibold">
                {fmtMoney(estTotal, listing?.currency, locale)}
              </span>
            </div>
            <p className="text-xs text-[var(--muted)]">{t.farmer.book.finalLockedHint}</p>
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
            <button
              onClick={onSubmit}
              disabled={pending}
              className="btn btn-primary w-full mt-3 disabled:opacity-50"
            >
              {pending
                ? t.common.submitting
                : isGoods
                ? t.farmer.book.placeOrder
                : t.farmer.book.requestBooking}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

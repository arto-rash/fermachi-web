"use client";

import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardHeader, Chevron } from "@/components/ui";
import { DateTimePicker } from "@/components/DateTimePicker";
import { ListingCard } from "@/components/ListingCard";
import { fmtMoney, fmtDateTime } from "@/lib/format";
import { useLocale, useT } from "@/components/LocaleProvider";
import { tBillingUnit, tListingType, tService } from "@/lib/i18n";
import { submitBooking } from "./actions";
import type { Category, Farm, Listing, ListingType } from "@/lib/api-types";

// Real MapLibre map (MapTiler satellite or keyless OpenStreetMap) – client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[220px] rounded-xl border border-[var(--border)] bg-[#eef1ea] animate-pulse" />
  ),
});

const pad = (n: number) => String(n).padStart(2, "0");
/** Format a Date as a `datetime-local` input value (local time, no tz suffix). */
const toLocalInput = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** Default schedule: two days out at 08:00 local, adjustable by the user. */
const DEFAULT_WHEN = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  d.setHours(8, 0, 0, 0);
  return toLocalInput(d);
};

export function BookForm({
  farms,
  categories,
  listings,
  initialListingId = null,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
  initialListingId?: number | null;
}) {
  const t = useT();
  const { locale } = useLocale();
  const [typeFilter, setTypeFilter] = useState<ListingType | "all">("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [listingId, setListingId] = useState<number | null>(initialListingId ?? null);
  // One farm is not a choice, so keep it filled (and its hectares with it).
  // With two or more, 0 means "not chosen" and the submit says so.
  const [farmId, setFarmId] = useState<number>(farms.length === 1 ? farms[0].id : 0);
  // Location: pick one of your farms, or drop a pin on the map.
  const [locMode, setLocMode] = useState<"farm" | "pin">(farms.length ? "farm" : "pin");
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [when, setWhen] = useState(DEFAULT_WHEN());
  const [hectares, setHectares] = useState<number>((farms.length === 1 ? farms[0].size_hectares : null) ?? 1);
  const [hours, setHours] = useState<number>(4);
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const visible = useMemo(
    () =>
      listings.filter(
        (l) =>
          // Imported partner listings are referral-only; the server rejects a
          // booking against them, so they never belong in the picker.
          !l.is_external && (typeFilter === "all" || l.type === typeFilter),
      ),
    [listings, typeFilter],
  );
  // Search by title + paginate the results.
  const PER_PAGE = 9;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? visible.filter((l) => l.title.toLowerCase().includes(q)) : visible;
  }, [visible, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, pageCount);
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE),
    [filtered, safePage],
  );
  const listing = useMemo(
    () => listings.find((l) => l.id === listingId) ?? null,
    [listings, listingId],
  );
  // Came in from a marketplace card: the listing is fixed, so skip the picker.
  const preselected =
    initialListingId != null && listings.some((l) => l.id === initialListingId);
  const farm = useMemo(() => farms.find((f) => f.id === farmId), [farms, farmId]);

  // Effective location for the order – from the chosen farm or the dropped pin.
  const loc = useMemo(() => {
    if (locMode === "farm" && farm) {
      return {
        farm_id: farm.id as number | null,
        lat: farm.latitude as number | null,
        lng: farm.longitude as number | null,
        address: (farm.address ?? null) as string | null,
      };
    }
    if (locMode === "pin" && pin) {
      return { farm_id: null, lat: pin.lat as number | null, lng: pin.lng as number | null, address: null as string | null };
    }
    return { farm_id: null as number | null, lat: null as number | null, lng: null as number | null, address: null as string | null };
  }, [locMode, farm, pin]);

  const isGoods = listing?.type === "goods";

  // Which amount the price is metered by – drives the single amount input below.
  const amountKind: "hectares" | "hours" | "quantity" | null = useMemo(() => {
    switch (listing?.price_unit) {
      case "per_hectare":
        return "hectares";
      case "per_hour":
        return "hours";
      case "per_day":
      case "per_trip":
      case "per_item":
      case "per_kg":
        return "quantity";
      default:
        return null;
    }
  }, [listing]);

  const estTotal = useMemo(() => {
    if (!listing || listing.price == null) return 0;
    switch (amountKind) {
      case "hectares":
        return listing.price * hectares;
      case "hours":
        return listing.price * hours;
      case "quantity":
        return listing.price * quantity;
      default:
        return listing.price;
    }
  }, [listing, amountKind, hectares, hours, quantity]);

  function onSubmit() {
    setError(null);
    if (!listing) {
      setError(t.farmer.book.pickListingFirst);
      return;
    }
    // Goods are collected/delivered by arrangement, so they need no
    // coordinates. Field work does: without them the server stores a job with
    // no location at all.
    if (listing.type !== "goods" && loc.lat == null) {
      setError(t.request.pickLocationErr);
      return;
    }
    startTransition(async () => {
      const res = await submitBooking(
        isGoods
          ? {
              listing_id: listing.id,
              quantity,
              farm_id: loc.farm_id,
              location_lat: loc.lat,
              location_lng: loc.lng,
              location_address: loc.address,
              notes: notes || null,
            }
          : {
              listing_id: listing.id,
              farm_id: loc.farm_id,
              scheduled_for: new Date(when).toISOString(),
              ...(amountKind === "hectares" ? { estimated_hectares: hectares } : {}),
              ...(amountKind === "hours" ? { estimated_hours: hours } : {}),
              ...(amountKind === "quantity" ? { quantity } : {}),
              location_lat: loc.lat,
              location_lng: loc.lng,
              location_address: loc.address,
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
    <div className="max-w-3xl mx-auto space-y-4">
        {/* Once something is chosen the picker collapses to just that product.
            Leaving the whole grid on screen made it hard to tell what you had
            actually selected. */}
        {listing && (
          <Card className="p-4 flex items-center gap-4">
            <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#eef1ea] shrink-0">
              {listing.photo_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={listing.photo_url} alt={listing.title} className="w-full h-full object-contain bg-[var(--background)]" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate">{listing.title}</div>
              <div className="text-sm text-[var(--muted)]">
                {tListingType(t, listing.type)}
                {listing.price != null
                  ? ` · ${fmtMoney(listing.price, listing.currency, locale)}${
                      listing.price_unit ? ` / ${tBillingUnit(t, listing.price_unit)}` : ""
                    }`
                  : ""}
              </div>
            </div>
            {preselected ? (
              // Arrived from a marketplace card: there is no picker to go back
              // to, so "change" means browsing again.
              <Link href="/marketplace" className="btn btn-outline btn-sm shrink-0">
                {t.listingView.change}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setListingId(null)}
                className="btn btn-outline btn-sm shrink-0"
              >
                {t.listingView.change}
              </button>
            )}
          </Card>
        )}

        {!preselected && !listing && (
        <Card>
          <CardHeader
            title={t.farmer.book.step1}
            subtitle={t.farmer.book.availableHint(filtered.length)}
          />
          <div className="px-5 pt-4 space-y-3">
            <div className="flex gap-2 flex-wrap">
              {TYPE_FILTERS.map((tf) => (
                <button
                  type="button"
                  key={tf}
                  onClick={() => {
                    setTypeFilter(tf);
                    setPage(1);
                  }}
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
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={t.common.search}
              className="input"
            />
          </div>
          <div className="p-5 pt-4">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-sm text-[var(--muted)]">
                {t.farmer.book.noMatches}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                  {paged.map((l) => (
                    <ListingCard
                      key={l.id}
                      listing={l}
                      selected={listingId === l.id}
                      onSelect={setListingId}
                    />
                  ))}
                </div>
                {pageCount > 1 && (
                  <div className="mt-5 flex items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      className="btn btn-outline btn-sm disabled:opacity-40"
                      aria-label="Previous"
                    >
                      <Chevron dir="left" size={16} />
                    </button>
                    <span className="text-xs text-[var(--muted)]">
                      {safePage} / {pageCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
                      disabled={safePage >= pageCount}
                      className="btn btn-outline btn-sm disabled:opacity-40"
                      aria-label="Next"
                    >
                      <Chevron dir="right" size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </Card>
        )}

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
                    className="input mt-1.5"
                    value={quantity || ""}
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
                    {t.farmer.book.preferredDate}
                  </label>
                  <DateTimePicker value={when} onChange={setWhen} />
                </div>
                {amountKind === "hectares" && (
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
                )}
                {amountKind === "hours" && (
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
                      value={hours || ""}
                      onChange={(e) => setHours(parseInt(e.target.value) || 0)}
                    />
                  </div>
                )}
                {amountKind === "quantity" && (
                  <div>
                    <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                      {t.farmer.book.quantity}
                      {listing?.unit ? ` (${listing.unit})` : ""}
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={1}
                      className="input mt-1.5"
                      value={quantity || ""}
                      onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                    />
                  </div>
                )}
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

        <Card>
          <CardHeader title={t.request.locationTitle} />
          <div className="p-5 space-y-4">
            <div className="flex gap-2 flex-wrap">
              {farms.length > 0 && (
                <button
                  type="button"
                  onClick={() => setLocMode("farm")}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                    locMode === "farm"
                      ? "border-[var(--primary)] bg-[#eaf2e6] text-[var(--primary)]"
                      : "border-[var(--border)] hover:bg-[#f0f3ec]"
                  }`}
                >
                  {t.request.useFarm}
                </button>
              )}
              <button
                type="button"
                onClick={() => setLocMode("pin")}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                  locMode === "pin"
                    ? "border-[var(--primary)] bg-[#eaf2e6] text-[var(--primary)]"
                    : "border-[var(--border)] hover:bg-[#f0f3ec]"
                }`}
              >
                {t.request.dropPin}
              </button>
            </div>

            {locMode === "farm" ? (
              <>
                <select
                  className="input"
                  value={farmId}
                  onChange={(e) => {
                    const id = Number(e.target.value);
                    setFarmId(id);
                    const f = farms.find((x) => x.id === id);
                    if (f) setHectares(f.size_hectares ?? 1);
                  }}
                >
                  {farmId === 0 && <option value={0}>{farms.length === 0 ? "–" : t.common.choose}</option>}
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                      {f.size_hectares != null ? ` · ${f.size_hectares} ${t.common.hectares}` : ""}
                    </option>
                  ))}
                </select>
                {farm && (
                  <FarmMap
                    readOnly
                    height={240}
                    initialBoundary={farm.boundary}
                    initialPoint={farm.boundary ? null : { lat: farm.latitude, lng: farm.longitude }}
                    center={{ lat: farm.latitude, lng: farm.longitude }}
                  />
                )}
              </>
            ) : (
              <>
                <FarmMap mode="point" height={280} initialPoint={pin} onPoint={setPin} />
                <div className="text-xs text-[var(--muted)]">
                  {pin
                    ? `${t.request.pickedPoint}: ${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`
                    : t.request.noLocation}
                </div>
              </>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title={t.farmer.book.step3} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.farmer.book.listing}</span>
              <span className="font-medium text-right">{listing?.title ?? "–"}</span>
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
                  <span className="font-medium">{farm?.name ?? "–"}</span>
                </div>
                {amountKind === "hectares" && (
                  <div className="flex justify-between">
                    <span className="text-[var(--muted)]">{t.common.hectares}</span>
                    <span className="font-medium">
                      {hectares} {t.common.hectares}
                    </span>
                  </div>
                )}
                {amountKind === "hours" && (
                  <div className="flex justify-between">
                    <span className="text-[var(--muted)]">{t.farmer.book.estHours}</span>
                    <span className="font-medium">{hours}</span>
                  </div>
                )}
                {amountKind === "quantity" && (
                  <div className="flex justify-between">
                    <span className="text-[var(--muted)]">{t.farmer.book.quantity}</span>
                    <span className="font-medium">
                      {quantity}
                      {listing?.unit ? ` ${listing.unit}` : ""}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">{t.farmer.book.preferredDate}</span>
                  <span className="font-medium">
                    {when ? fmtDateTime(new Date(when).toISOString(), locale) : "–"}
                  </span>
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
          </div>
        </Card>

        {/* Final action row – sits at the end of the form (not sticky). */}
        <div className="px-4 sm:px-6 py-3 bg-white border border-[var(--border)] rounded-xl flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">
              {t.farmer.book.estimatedTotal}
            </div>
            <div className="text-lg font-semibold truncate">
              {listing ? fmtMoney(estTotal, listing.currency, locale) : "–"}
            </div>
          </div>
          <button
            onClick={onSubmit}
            disabled={pending || !listing}
            title={listing ? undefined : t.farmer.book.pickListingFirst}
            className="btn btn-primary shrink-0 disabled:opacity-50"
          >
            {pending
              ? t.common.submitting
              : isGoods
              ? t.farmer.book.placeOrder
              : t.farmer.book.requestBooking}
          </button>
        </div>
    </div>
  );
}

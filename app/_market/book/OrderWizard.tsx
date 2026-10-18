"use client";

import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Card, Icon, SectionHeader, SegmentedPills, pillClass, type IconName } from "@/components/ui";
import { StepDots, StepTitle, SummaryRow, WizardBar } from "@/components/Wizard";
import { WhenPicker, whenSummary } from "@/components/WhenPicker";
import { PhotoPlaceholder, tintFor } from "@/components/ListingCard";
import { sceneFor } from "@/components/placeholder-art";
import { fmtMoney } from "@/lib/format";
import { tBillingUnit, tService } from "@/lib/i18n";
import { submitBooking, submitOpenRequest } from "./actions";
import type { Category, Farm, Listing } from "@/lib/api-types";

// Real MapLibre map – client-only.
const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => <div className="h-[300px] w-full animate-pulse rounded-xl bg-[var(--border-soft)]" />,
});

/** Tomorrow at 08:00. */
function defaultWhen() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(8, 0, 0, 0);
  return d;
}
const num = (s: string) => {
  const v = Number(s.replace(",", "."));
  return s.trim() !== "" && Number.isFinite(v) ? v : null;
};
const trim = (n: number) => String(Number.isInteger(n) ? n : Math.round(n * 100) / 100);
type Point = { lat: number; lng: number };

/** Every id under a category (listings attach to leaves; a root pill matches its subtree). */
function subtreeIds(c: Category): number[] {
  return [c.id, ...(c.children ?? []).flatMap(subtreeIds)];
}

/**
 * Place an order, as in the app (features/book/book_screen.dart). Two flows,
 * switched by the segmented pills:
 * - book a listing: pick, details, confirm (from a listing it starts at details);
 * - post an open request: category, where and when, confirm.
 * One decision per screen, numbered dots on top, Back / Continue below.
 */
export function OrderWizard({
  farms,
  categories,
  listings,
  initialListingId = null,
  defaultRequest = false,
  tractorOpen = false,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
  initialListingId?: number | null;
  defaultRequest?: boolean;
  /** Tractor work is ordered through the tractor-job wizard. */
  tractorOpen?: boolean;
}) {
  const t = useT();
  const [request, setRequest] = useState(defaultRequest && initialListingId == null);
  if (initialListingId != null) {
    return <BookListing farms={farms} categories={categories} listings={listings} presetId={initialListingId} />;
  }
  return (
    <div className="mx-auto max-w-[720px] lg:max-w-none">
      <SegmentedPills<"book" | "request">
        value={request ? "request" : "book"}
        onChange={(v) => setRequest(v === "request")}
        options={[
          { value: "book", label: t.bookFlow.modeBookListing, icon: "tag" },
          { value: "request", label: t.bookFlow.modePostRequest, icon: "megaphone" },
        ]}
      />
      {request ? (
        <PostRequest farms={farms} categories={categories} tractorOpen={tractorOpen} />
      ) : (
        <BookListing farms={farms} categories={categories} listings={listings} presetId={null} />
      )}
    </div>
  );
}

/** A selectable row with a radio (farms, delivery options). */
function SelectRow({
  active,
  title,
  subtitle,
  icon,
  onClick,
  disabled = false,
}: {
  active: boolean;
  title: string;
  subtitle: string;
  icon: IconName;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={`flex w-full items-center gap-3 rounded-[10px] border-[1.5px] bg-[var(--card)] p-3 text-left disabled:opacity-45 ${
        active ? "border-[var(--primary)]" : "border-[var(--border)]"
      }`}
    >
      <Icon name={icon} size={20} className={active ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-xs text-[var(--muted)]">{subtitle}</span>
      </span>
      <Icon name={active ? "radioOn" : "radioOff"} size={20} className={active ? "text-[var(--primary)]" : "text-[var(--muted-soft)]"} />
    </button>
  );
}

/** Farm-or-pin toggle chip, shared by both flows. */
function LocChip({ active, icon, label, onClick }: { active: boolean; icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 py-2.5 text-[13px] font-semibold ${
        active
          ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
          : "border-[var(--border)] bg-[var(--card)]"
      }`}
    >
      <Icon name={icon} size={15} className={active ? "" : "text-[var(--muted)]"} />
      <span className="truncate">{label}</span>
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  numeric = false,
  area = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  numeric?: boolean;
  area?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-[13px] font-semibold">{label}</span>
      {area ? (
        <textarea className="input mt-1.5" rows={4} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input
          className="input mt-1.5"
          inputMode={numeric ? "decimal" : undefined}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {hint && <span className="mt-1 block text-xs text-[var(--muted)]">{hint}</span>}
    </label>
  );
}

/** Where: your farms as radio rows, or a pin on the map. */
function PlacePicker({
  farms,
  usePoint,
  setUsePoint,
  farmId,
  setFarmId,
  point,
  setPoint,
}: {
  farms: Farm[];
  usePoint: boolean;
  setUsePoint: (v: boolean) => void;
  farmId: number | null;
  setFarmId: (id: number) => void;
  point: Point | null;
  setPoint: (p: Point) => void;
}) {
  const t = useT();
  const F = t.bookFlow;
  return (
    <div>
      <SectionHeader title={F.locationLabel} />
      <div className="flex gap-2">
        <LocChip active={!usePoint} icon="map" label={F.useMyFarm} onClick={() => setUsePoint(false)} />
        <LocChip active={usePoint} icon="pin" label={F.dropPin} onClick={() => setUsePoint(true)} />
      </div>
      <div className="mt-2 space-y-2">
        {!usePoint ? (
          farms.length === 0 ? (
            <Card className="p-4">
              <p className="text-[15px] text-[var(--muted)]">{F.noFarmsYet}</p>
              <Link href="/farms" className="btn btn-outline mt-3">
                <Icon name="plus" size={18} />
                {F.addAFarm}
              </Link>
            </Card>
          ) : (
            farms.map((f) => (
              <SelectRow
                key={f.id}
                active={farmId === f.id}
                title={f.name}
                subtitle={[f.size_hectares != null ? `${trim(f.size_hectares)} ${t.booking.ha}` : null, f.region ?? f.address ?? F.locationSet]
                  .filter(Boolean)
                  .join(" · ")}
                icon="map"
                onClick={() => setFarmId(f.id)}
              />
            ))
          )
        ) : (
          <>
            <p className="text-[13px] text-[var(--muted)]">{F.pickLocationHint}</p>
            <FarmMap
              mode="point"
              height={300}
              initialPoint={point}
              center={farms[0] ? { lat: Number(farms[0].latitude), lng: Number(farms[0].longitude) } : null}
              onPoint={setPoint}
            />
            {point && (
              <p className="text-[13px] text-[var(--muted)]">
                {F.locationSelected}: {point.lat.toFixed(4)}, {point.lng.toFixed(4)}
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** One summary row: icon, label, value. */
type SumRow = { icon: IconName; label: string; value: string };

/**
 * The laptop's order summary beside the steps: what's being ordered and every
 * choice made so far, with the estimate once there is one. Sticky, so it stays
 * in view on long steps. Hidden on a phone, where the confirm step does this.
 */
function SummaryAside({
  title,
  listing,
  heading,
  rows,
  estimate,
  currency,
  empty,
}: {
  title: string;
  listing?: Listing | null;
  /** Shown instead of a listing (the open request's category). */
  heading?: string | null;
  rows: SumRow[];
  estimate?: number | null;
  currency?: string | null;
  empty: string;
}) {
  const t = useT();
  const { locale } = useLocale();
  return (
    <aside className="hidden lg:sticky lg:top-4 lg:block">
      <Card className="space-y-3 p-4">
        <div className="text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--muted)]">{title}</div>
        {listing ? (
          <div className="flex items-center gap-3">
            <span className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-[var(--border-soft)]">
              {listing.photo_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={listing.photo_url} alt="" className="h-full w-full object-cover" />
              ) : (
                <PhotoPlaceholder tint={tintFor(listing.type)} scene={sceneFor(listing.type, listing.category_path)} label={t.card.noPhoto} />
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="line-clamp-2 text-[15px] font-bold leading-snug">{listing.title}</span>
              <span className="block truncate text-[13px] font-extrabold text-[var(--primary)]">
                {listing.price != null
                  ? `${fmtMoney(listing.price, listing.currency, locale)}${listing.price_unit ? `/${tBillingUnit(t, listing.price_unit)}` : ""}`
                  : t.listingView.priceOnRequest}
              </span>
            </span>
          </div>
        ) : heading ? (
          <div className="text-[15px] font-bold">{heading}</div>
        ) : (
          <p className="text-[13px] text-[var(--muted)]">{empty}</p>
        )}
        {rows.length > 0 && (
          <div className="border-t border-[var(--border)] pt-1">
            {rows.map((r) => (
              <SummaryRow key={r.label} icon={r.icon} label={r.label} value={r.value} />
            ))}
          </div>
        )}
        {estimate != null && (
          <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--primary-soft)] px-3 py-2.5">
            <span className="text-[13px] text-[var(--muted)]">{t.bookFlow.estimatedTotal}</span>
            <span className="text-lg font-extrabold text-[var(--primary)]">{fmtMoney(estimate, currency ?? null, locale)}</span>
          </div>
        )}
      </Card>
    </aside>
  );
}

// ---------------------------------------------------------------- Book a listing
function BookListing({
  farms,
  categories,
  listings,
  presetId,
}: {
  farms: Farm[];
  categories: Category[];
  listings: Listing[];
  presetId: number | null;
}) {
  const t = useT();
  const F = t.bookFlow;
  const B = t.booking;
  const { locale } = useLocale();
  const router = useRouter();
  const firstStep = presetId != null ? 2 : 1;
  const [step, setStep] = useState(firstStep);
  const [pickedId, setPickedId] = useState<number | null>(presetId);
  const [search, setSearch] = useState("");
  const [rootId, setRootId] = useState<number | null>(null);
  const [farmIdPref, setFarmId] = useState<number | null>(null);
  const [when, setWhen] = useState(defaultWhen);
  const [quantity, setQuantity] = useState("1");
  const firstFarmHa = farms[0]?.size_hectares;
  const [hectares, setHectares] = useState(firstFarmHa != null ? trim(firstFarmHa) : "");
  const [hours, setHours] = useState("4");
  const [usePointPref, setUsePoint] = useState<boolean | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [delivery, setDelivery] = useState<"pickup" | "seller_delivery">("pickup");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();

  const listing = listings.find((l) => l.id === pickedId) ?? null;
  const isGoods = listing?.type === "goods";
  const farmId = farmIdPref ?? farms[0]?.id ?? null;
  const farm = farms.find((f) => f.id === farmId) ?? null;
  // Services and rentals need a place, as does seller delivery: a farm or a pin.
  const needsPlace = !!listing && (!isGoods || delivery === "seller_delivery");
  const usePoint = usePointPref ?? farms.length === 0;
  const isHourly = !isGoods && listing?.price_unit === "per_hour";
  const hectaresPrefilled = farm?.size_hectares != null && hectares === trim(farm.size_hectares);

  let estimate: number | null = null;
  if (listing?.price != null) {
    const p = listing.price;
    if (isGoods) estimate = (num(quantity) ?? 0) > 0 ? p * num(quantity)! : null;
    else if (listing.price_unit === "per_hectare") estimate = (num(hectares) ?? 0) > 0 ? p * num(hectares)! : null;
    else if (isHourly) estimate = (num(hours) ?? 0) > 0 ? p * num(hours)! : null;
    else estimate = p;
  }

  const roots = categories;
  const results = useMemo(() => {
    const root = roots.find((c) => c.id === rootId);
    const ids = root ? new Set(subtreeIds(root)) : null;
    const q = search.trim().toLowerCase();
    return listings.filter(
      (l) =>
        // Imported listings are referral-only: never bookable.
        !l.is_external &&
        (!ids || (l.category && ids.has(l.category.id))) &&
        (!q || l.title.toLowerCase().includes(q)),
    );
  }, [listings, roots, rootId, search]);

  function validate(): string | null {
    if (!listing) return F.pickListingFirst;
    if (isGoods && !((num(quantity) ?? 0) > 0)) return F.enterQuantity;
    if (isHourly) {
      const h = num(hours) ?? 0;
      if (!Number.isInteger(h) || h < 1 || h > 240) return F.enterHours;
    }
    if (needsPlace) {
      if (usePoint && !point) return F.pickLocationFirst;
      if (!usePoint && farmId == null) return F.addFarmFirst;
    }
    return null;
  }

  function submit() {
    if (!listing) return;
    start(async () => {
      const place = needsPlace
        ? usePoint
          ? { farm_id: null, location_lat: point?.lat ?? null, location_lng: point?.lng ?? null }
          : { farm_id: farmId, location_lat: farm ? Number(farm.latitude) : null, location_lng: farm ? Number(farm.longitude) : null, location_address: farm?.address ?? null }
        : {};
      const res = await submitBooking({
        listing_id: listing.id,
        ...place,
        scheduled_for: isGoods ? null : when.toISOString(),
        quantity: isGoods ? num(quantity) ?? 1 : null,
        delivery_method: isGoods ? delivery : null,
        estimated_hectares: !isGoods && hectares ? num(hectares) : null,
        estimated_hours: isHourly ? num(hours) : null,
        notes: notes.trim() || null,
      });
      if (!res.ok) setError(res.message || F.couldNotPlaceOrder);
      else router.push(`/bookings/${res.bookingId}`);
    });
  }

  function next() {
    setError(null);
    if (step === 1) {
      if (!listing) return setError(F.pickListingFirst);
      return setStep(2);
    }
    const problem = validate();
    if (problem) return setError(problem);
    if (step === 2) return setStep(3);
    submit();
  }

  const pointLabel = point ? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : "–";
  // The laptop summary: only what's been chosen so far (nothing on step 1).
  const sumRows: SumRow[] = [];
  if (listing && step >= 2) {
    const placeRow = (): SumRow | null =>
      !usePoint && farm ? { icon: "map", label: F.farm, value: farm.name } : usePoint && point ? { icon: "pin", label: F.locationLabel, value: pointLabel } : null;
    if (isGoods) {
      if ((num(quantity) ?? 0) > 0) sumRows.push({ icon: "cube", label: F.quantity, value: `${quantity}${listing.unit ? ` ${listing.unit}` : ""}` });
      sumRows.push({ icon: "car", label: B.delivery, value: delivery === "pickup" ? B.deliveryPickup : B.deliverySeller });
      const pr = delivery === "seller_delivery" ? placeRow() : null;
      if (pr) sumRows.push(pr);
    } else {
      sumRows.push({ icon: "calendar", label: F.when, value: whenSummary(when, locale) });
      const pr = needsPlace ? placeRow() : null;
      if (pr) sumRows.push(pr);
      if (listing.price_unit === "per_hectare" && hectares) sumRows.push({ icon: "resize", label: F.estimatedSize, value: `${hectares} ${B.ha}` });
      if (isHourly && hours) sumRows.push({ icon: "time", label: F.estHours, value: hours });
    }
  }

  let pane: React.ReactNode = null;
  if (step === 1) {
    pane = (
      <>
        <StepTitle>{F.whatDoYouNeed}</StepTitle>
        <input className="input" style={{ fontSize: 15 }} placeholder={t.discover.searchPlaceholder} value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 min-[600px]:mx-0 min-[600px]:px-0">
          <button type="button" onClick={() => setRootId(null)} className={pillClass(rootId == null)}>
            {t.discover.all}
          </button>
          {roots.map((c) => (
            <button key={c.id} type="button" onClick={() => setRootId(c.id)} className={pillClass(rootId === c.id)}>
              {tService(t, c.slug, c.name)}
            </button>
          ))}
        </div>
        {results.length === 0 ? (
          <Card className="p-4 text-[15px] text-[var(--muted)]">{F.noListingsAvailable}</Card>
        ) : (
          <div className="space-y-2">
            {results.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => {
                  setPickedId(l.id);
                  setError(null);
                  setStep(2);
                }}
                className={`card flex w-full items-center gap-3 p-2.5 text-left ${pickedId === l.id ? "border-[var(--primary)] ring-2 ring-[var(--primary)]" : ""}`}
              >
                <span className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-[14px] bg-[var(--border-soft)]">
                  {l.photo_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={l.photo_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <PhotoPlaceholder tint={tintFor(l.type)} scene={sceneFor(l.type, l.category_path)} label={t.card.noPhoto} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[10px] font-bold uppercase tracking-[0.4px] text-[var(--primary)]">
                    {l.category ? tService(t, l.category.slug, l.category.name) : ""}
                  </span>
                  <span className="block truncate text-[15px] font-bold">{l.title}</span>
                  <span className="block truncate text-[13px] font-extrabold text-[var(--primary)]">
                    {l.price != null
                      ? `${fmtMoney(l.price, l.currency, locale)}${l.price_unit ? `/${tBillingUnit(t, l.price_unit)}` : ""}`
                      : t.listingView.priceOnRequest}
                  </span>
                </span>
                <Icon name="chevronForward" size={18} className="text-[var(--muted)]" />
              </button>
            ))}
          </div>
        )}
      </>
    );
  } else if (step === 2 && listing) {
    pane = (
      <>
        <StepTitle>{F.stepDetails}</StepTitle>
        <Card className="flex items-center gap-3 p-4">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--primary-soft)] text-[var(--primary)]">
            <Icon name="tag" filled size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[13px] text-[var(--muted)]">{isGoods ? F.ordering : F.requesting}</div>
            <div className="truncate text-[15px] font-bold">{listing.title}</div>
          </div>
          {presetId != null && (
            <Link href={`/marketplace/${listing.id}`} className="px-1 py-2 text-sm font-bold text-[var(--primary)]">
              {t.listingView.change}
            </Link>
          )}
        </Card>
        {isGoods ? (
          <>
            <Field
              label={`${F.quantity}${listing.unit ? ` (${listing.unit})` : ""}`}
              placeholder={F.quantityPlaceholder}
              numeric
              value={quantity}
              onChange={setQuantity}
              hint={listing.quantity_available != null ? `${trim(listing.quantity_available)} ${F.available}` : undefined}
            />
            <div className="space-y-2">
              <SectionHeader title={B.delivery} />
              <SelectRow
                active={delivery === "pickup"}
                title={B.deliveryPickup}
                subtitle={B.deliveryFreePickup}
                icon="walk"
                onClick={() => setDelivery("pickup")}
              />
              <SelectRow
                active={delivery === "seller_delivery"}
                title={B.deliverySeller}
                subtitle={B.deliveryFee}
                icon="car"
                onClick={() => setDelivery("seller_delivery")}
              />
              <SelectRow active={false} disabled title={`${B.deliveryPlatform} · ${B.comingSoon}`} subtitle="Fermachi" icon="cube" />
            </div>
          </>
        ) : (
          <>
            <div>
              <SectionHeader title={F.when} />
              <WhenPicker value={when} onChange={setWhen} />
            </div>
            {listing.price_unit === "per_hectare" && (
              <Field
                label={F.estimatedSize}
                placeholder={F.estimatedSizePlaceholder}
                numeric
                value={hectares}
                onChange={setHectares}
                hint={hectaresPrefilled ? F.farmSizePrefilled : F.estimatedSizeHint}
              />
            )}
            {isHourly && <Field label={F.estHours} placeholder="4" numeric value={hours} onChange={setHours} />}
          </>
        )}
        {needsPlace && (
          <PlacePicker
            farms={farms}
            usePoint={usePoint}
            setUsePoint={setUsePoint}
            farmId={farmId}
            setFarmId={(id) => {
              setFarmId(id);
              const f = farms.find((x) => x.id === id);
              if (f?.size_hectares != null) setHectares(trim(f.size_hectares));
            }}
            point={point}
            setPoint={setPoint}
          />
        )}
      </>
    );
  } else if (listing) {
    pane = (
      <>
        <StepTitle>{F.stepConfirm}</StepTitle>
        <Card className="p-4">
          <SummaryRow icon="tag" label={isGoods ? F.ordering : F.requesting} value={listing.title} />
          {isGoods ? (
            <>
              <SummaryRow icon="cube" label={F.quantity} value={`${quantity}${listing.unit ? ` ${listing.unit}` : ""}`} />
              <SummaryRow icon="car" label={B.delivery} value={delivery === "pickup" ? B.deliveryPickup : B.deliverySeller} />
              {delivery === "seller_delivery" && !usePoint && farm && <SummaryRow icon="map" label={F.farm} value={farm.name} />}
              {delivery === "seller_delivery" && usePoint && <SummaryRow icon="pin" label={F.locationLabel} value={pointLabel} />}
            </>
          ) : (
            <>
              {!usePoint && farm && <SummaryRow icon="map" label={F.farm} value={farm.name} />}
              {usePoint && <SummaryRow icon="pin" label={F.locationLabel} value={pointLabel} />}
              <SummaryRow icon="calendar" label={F.when} value={whenSummary(when, locale)} />
              {listing.price_unit === "per_hectare" && hectares && (
                <SummaryRow icon="resize" label={F.estimatedSize} value={`${hectares} ${t.booking.ha}`} />
              )}
              {isHourly && <SummaryRow icon="time" label={F.estHours} value={hours} />}
            </>
          )}
        </Card>
        {estimate != null && (
          <div className="flex items-center gap-3 rounded-[20px] bg-[var(--primary-soft)] p-4">
            <div className="min-w-0 flex-1">
              <div className="text-[13px] text-[var(--muted)]">{F.estimatedTotal}</div>
              <div className="text-[22px] font-extrabold text-[var(--primary)]">{fmtMoney(estimate, listing.currency, locale)}</div>
            </div>
            <Icon name="cash" size={28} className="text-[var(--primary)]" />
          </div>
        )}
        <Field label={F.notesForProvider} placeholder={F.notesPlaceholder} area value={notes} onChange={setNotes} />
      </>
    );
  }

  return (
    // Laptop: the steps on the left, the order summary beside them.
    <div className="mx-auto max-w-[720px] lg:grid lg:max-w-none lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
      <div className="min-w-0">
        <StepDots step={step} total={3} />
        {/* key: each step fades in fresh, as in the app. */}
        <div key={step} className="animate-rise space-y-4">
          {pane}
        </div>
        {error && <p className="mt-4 text-[13px] text-[var(--danger)]">{error}</p>}
        <WizardBar
          onBack={step > firstStep ? () => { setError(null); setStep(step - 1); } : undefined}
          nextLabel={step < 3 ? F.continue : isGoods ? F.placeOrder : F.sendRequest}
          nextIcon={step < 3 ? "chevronForward" : isGoods ? "cart" : "send"}
          disabled={step === 1 && !listing}
          loading={saving}
          onNext={next}
        />
      </div>
      <SummaryAside
        title={F.yourOrder}
        listing={listing}
        rows={sumRows}
        estimate={step >= 2 ? estimate : null}
        currency={listing?.currency}
        empty={F.pickListingFirst}
      />
    </div>
  );
}

// ---------------------------------------------------------------- Open request
function PostRequest({ farms, categories, tractorOpen }: { farms: Farm[]; categories: Category[]; tractorOpen: boolean }) {
  const t = useT();
  const F = t.bookFlow;
  const { locale } = useLocale();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [usePoint, setUsePoint] = useState(farms.length === 0);
  const [farmIdPref, setFarmId] = useState<number | null>(null);
  const [point, setPoint] = useState<Point | null>(null);
  const [when, setWhen] = useState(defaultWhen);
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();

  const category = categories.find((c) => c.id === categoryId) ?? null;
  const isGoods = category?.type === "goods";
  const farmId = farmIdPref ?? farms[0]?.id ?? null;
  const farm = farms.find((f) => f.id === farmId) ?? null;

  function validatePlace(): string | null {
    if (!usePoint && farmId == null) return F.pickLocationFirst;
    if (usePoint && !point) return F.pickLocationFirst;
    if (isGoods && !((num(quantity) ?? 0) > 0)) return F.enterQuantity;
    return null;
  }

  function submit() {
    if (!category) return;
    start(async () => {
      const loc = usePoint
        ? { lat: point!.lat, lng: point!.lng, address: null }
        : { lat: Number(farm!.latitude), lng: Number(farm!.longitude), address: farm!.address ?? null };
      const res = await submitOpenRequest({
        category_id: category.id,
        farm_id: usePoint ? null : farmId,
        location_lat: loc.lat,
        location_lng: loc.lng,
        location_address: loc.address,
        scheduled_for: isGoods ? null : when.toISOString(),
        quantity: isGoods ? num(quantity) ?? 1 : null,
        notes: notes.trim() || null,
      });
      if (!res.ok) setError(res.message || F.couldNotPostRequest);
      else router.push(`/bookings/${res.bookingId}`);
    });
  }

  function next() {
    setError(null);
    if (step === 1) {
      if (categoryId == null) return setError(F.pickCategoryFirst);
      return setStep(2);
    }
    const problem = validatePlace();
    if (problem) return setError(problem);
    if (step === 2) return setStep(3);
    submit();
  }

  // The laptop summary: the category, then place and when once chosen.
  const sumRows: SumRow[] = [];
  if (category && step >= 2) {
    const where = !usePoint ? farm?.name ?? null : point ? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : null;
    if (where) sumRows.push({ icon: "map", label: F.locationLabel, value: where });
    if (isGoods) {
      if ((num(quantity) ?? 0) > 0) sumRows.push({ icon: "cube", label: F.quantity, value: quantity });
    } else {
      sumRows.push({ icon: "calendar", label: F.when, value: whenSummary(when, locale) });
    }
  }

  let pane: React.ReactNode;
  if (step === 1) {
    pane = (
      <>
        <StepTitle>{F.chooseCategory}</StepTitle>
        <div className="flex items-center gap-3 rounded-[20px] bg-[var(--primary-soft)] p-4 text-[var(--primary)]">
          <Icon name="megaphone" size={22} />
          <p className="text-[15px]">{F.postRequestHint}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                // Tractor work has its own order (offers, a date window, a price range).
                if (tractorOpen && c.tractor_work) return router.push(`/tractor/new?work=${c.id}`);
                setCategoryId(c.id);
                setError(null);
                setStep(2);
              }}
              className={`rounded-full border px-4 py-2.5 text-[13px] font-semibold ${
                categoryId === c.id
                  ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : "border-[var(--border)] bg-[var(--card)]"
              }`}
            >
              {tService(t, c.slug, c.name)}
            </button>
          ))}
        </div>
      </>
    );
  } else if (step === 2) {
    pane = (
      <>
        <StepTitle>{F.whereAndWhen}</StepTitle>
        <PlacePicker
          farms={farms}
          usePoint={usePoint}
          setUsePoint={setUsePoint}
          farmId={farmId}
          setFarmId={setFarmId}
          point={point}
          setPoint={setPoint}
        />
        {category &&
          (isGoods ? (
            <Field label={F.quantity} placeholder={F.quantityPlaceholder} numeric value={quantity} onChange={setQuantity} />
          ) : (
            <div>
              <SectionHeader title={F.when} />
              <WhenPicker value={when} onChange={setWhen} />
            </div>
          ))}
      </>
    );
  } else {
    const where = !usePoint ? farm?.name ?? "–" : point ? `${point.lat.toFixed(4)}, ${point.lng.toFixed(4)}` : "–";
    pane = (
      <>
        <StepTitle>{F.stepConfirm}</StepTitle>
        <Card className="p-4">
          {category && <SummaryRow icon="albums" label={t.request.category} value={tService(t, category.slug, category.name)} />}
          <SummaryRow icon="map" label={F.locationLabel} value={where} />
          {isGoods ? (
            <SummaryRow icon="cube" label={F.quantity} value={quantity} />
          ) : (
            <SummaryRow icon="calendar" label={F.when} value={whenSummary(when, locale)} />
          )}
        </Card>
        <Field label={F.notesForProvider} placeholder={F.notesPlaceholder} area value={notes} onChange={setNotes} />
      </>
    );
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-6">
      <div className="min-w-0">
        <StepDots step={step} total={3} />
        <div key={step} className="animate-rise space-y-4">
          {pane}
        </div>
        {error && <p className="mt-4 text-[13px] text-[var(--danger)]">{error}</p>}
        <WizardBar
          onBack={step > 1 ? () => { setError(null); setStep(step - 1); } : undefined}
          nextLabel={step < 3 ? F.continue : F.postRequest}
          nextIcon={step < 3 ? "chevronForward" : "megaphone"}
          disabled={step === 1 && categoryId == null}
          loading={saving}
          onNext={next}
        />
      </div>
      <SummaryAside
        title={F.yourRequest}
        heading={category ? tService(t, category.slug, category.name) : null}
        rows={sumRows}
        empty={F.pickCategoryFirst}
      />
    </div>
  );
}

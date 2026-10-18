"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { CategoryPicker } from "@/components/CategoryPicker";
import { CityPicker, type CityValue } from "@/components/CityPicker";
import { useLocale, useT } from "@/components/LocaleProvider";
import { Fab } from "@/components/Fab";
import { addTractorAction, editTractorAction, uploadImageAction, uploadVideoAction } from "./actions";
import {
  AuctionFields,
  ConditionReport,
  ImageField,
  Input,
  Labeled,
  LotGradeField,
} from "@/components/listing-form/fields";
import { humanSize, UPLOAD_BODY_LIMIT_BYTES } from "@/lib/image-resize";
import { tListingType, tLotGrade, tPriceUnitOption, tService } from "@/lib/i18n";
import type { AuctionEvent, Category, Listing, ListingType, LotGrade, PriceUnit, SaleMode } from "@/lib/api-types";
import { guessCity, type City } from "@/lib/cities";


const PRICE_UNITS: PriceUnit[] = [
  "per_hour",
  "per_day",
  "per_hectare",
  "per_trip",
  "per_item",
  "per_kg",
];

/**
 * Where the form opens: the listing's own place when editing, else a guess
 * from the seller's profile region, so most sellers never touch the field.
 */
function initialCity(cities: City[], editing?: Listing, region?: string | null): CityValue | null {
  const loc = editing?.location;
  const own = loc?.city ? cities.find((c) => c.slug === loc.city) : null;
  if (own) {
    const pinned = loc?.lat != null && loc?.lng != null;
    return {
      slug: own.slug,
      lat: pinned ? loc!.lat! : own.lat,
      lng: pinned ? loc!.lng! : own.lng,
      exact: pinned && (Math.abs(loc!.lat! - own.lat) > 1e-4 || Math.abs(loc!.lng! - own.lng) > 1e-4),
    };
  }
  if (editing) return null;
  const guess = guessCity(cities, region);
  return guess ? { slug: guess.slug, lat: guess.lat, lng: guess.lng, exact: false } : null;
}

// Common goods units offered as a dropdown; "other" reveals a free-text field.
const UNIT_OPTIONS = ["kq", "ton", "litr", "ədəd", "kisə"];

export function AddListingDialog({
  categories,
  cities = [],
  defaultRegion = null,
  editing,
  sales = [],
  trigger = "button",
  defaultOpen = false,
}: {
  categories: Category[];
  /** Places a listing can be in (GET /cities). Empty if that call failed. */
  cities?: City[];
  /** The seller's profile region, used to pre-pick the city on a new listing. */
  defaultRegion?: string | null;
  /** Open sales a lot can be filed into; empty when none are scheduled. */
  sales?: AuctionEvent[];
  /** When provided, the dialog edits this listing instead of creating a new one. */
  editing?: Listing;
  /** How the opener renders: a primary button (default), an outline button, or
   * the phone list screen's bottom-right FAB (there is no /listings/new route,
   * so this dialog is the only way to create one). */
  trigger?: "button" | "outline" | "fab";
  /** Open on arrival (the + sheet's "Create a listing" links here with ?new=1). */
  defaultOpen?: boolean;
}) {
  const { t, locale } = useLocale();
  const isEdit = !!editing;
  const [open, setOpen] = useState(defaultOpen);
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const router = useRouter();

  // 0 means "not chosen yet". Seeding this with categories[0] pre-selected the
  // first category, so a listing could be filed under something never picked.
  const [categoryId, setCategoryId] = useState<number>(editing?.category_id ?? 0);
  // Same four steps as the app's "new listing" wizard: what, details, price,
  // confirm. Steps are hidden rather than unmounted so every input stays in the
  // form and still submits (the server action reads FormData).
  const [step, setStep] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);
  const [summary, setSummary] = useState<{ label: string; value: string }[]>([]);
  // "Next" and "Submit" occupy the same corner, so a fast double tap on the
  // last "Next" would land on Submit the moment it renders and post the form
  // before the confirm step was ever read. The submit arms itself a beat after
  // the confirm step paints.
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (step !== 4) {
      setArmed(false);
      return;
    }
    const id = setTimeout(() => setArmed(true), 350);
    return () => clearTimeout(id);
  }, [step]);

  const stepTitles = [
    t.owner.fleet.stepWhat,
    t.owner.fleet.stepDetails,
    t.owner.fleet.stepPrice,
    t.owner.fleet.stepConfirm,
  ];

  // A step can only be left once it holds what the next one needs. Reading the
  // title off the live form keeps the inputs uncontrolled (as they were).
  const titleFilled = () =>
    !!(new FormData(formRef.current ?? undefined).get("title") as string | null)?.trim();
  const canAdvance = step === 1 ? categoryId > 0 : true;
  const [city, setCity] = useState<CityValue | null>(() => initialCity(cities, editing, defaultRegion));
  // Only demanded when the list loaded; a failed fetch must not block posting.
  const cityMissing = cities.length > 0 && !city;

  function goNext() {
    if (step === 2 && !titleFilled()) {
      setError(t.owner.fleet.titleLabel);
      return;
    }
    if (step === 3 && cityMissing) {
      setError(t.cityPicker.required);
      return;
    }
    setError(null);
    if (step === 3) {
      // Snapshot the form for the confirm step: what they approve is exactly
      // what will be submitted.
      const fd = new FormData(formRef.current ?? undefined);
      const val = (k: string) => (fd.get(k) as string | null)?.trim() || "–";
      const rows = [
        { label: t.owner.fleet.categoryLabel.replace(" *", ""), value: category ? tService(t, category.slug, category.name) : "–" },
        { label: t.owner.fleet.titleLabel.replace(" *", ""), value: val("title") },
      ];
      if (isAuction) {
        rows.push({ label: t.auction.form.saleMode, value: t.auction.form.auction });
        rows.push({ label: t.auction.grade, value: tLotGrade(t, lotGrade) });
        if (inSale) {
          const sale = sales.find((x) => String(x.id) === eventId);
          if (sale) rows.push({ label: t.auction.saleTitle, value: sale.title });
        }
        const buyNow = (fd.get("auction_buy_now_price") as string | null)?.trim();
        if (buyNow) rows.push({ label: t.auction.buyNowPrice, value: buyNow });
        rows.push({ label: t.auction.form.startingPrice, value: val("auction_starting_price") });
        const reserve = (fd.get("auction_reserve_price") as string | null)?.trim();
        if (reserve) rows.push({ label: t.auction.form.reservePrice, value: reserve });
        rows.push({
          label: t.auction.form.duration,
          value: t.auction.form.days(Number(fd.get("auction_duration_days") ?? 7)),
        });
      } else {
        rows.push({ label: t.owner.fleet.priceLabel.replace(" *", ""), value: val("price") });
      }
      if (isGoods) rows.push({ label: t.owner.fleet.quantityLabel.replace(" *", ""), value: val("quantity_available") });
      const place = cities.find((c) => c.slug === city?.slug);
      if (place) rows.push({ label: t.cityPicker.label.replace(" *", ""), value: place.name[locale] });
      setSummary(rows);
    }
    setStep(step + 1);
  }
  // Unit dropdown: a preset value, "other" (custom text), or "" (none).
  const [unitMode, setUnitMode] = useState<string>(
    editing?.unit ? (UNIT_OPTIONS.includes(editing.unit) ? editing.unit : "other") : "",
  );
  // The selected node can sit anywhere in the taxonomy tree, so index it flat.
  const byId = useMemo(() => {
    const map = new Map<number, Category>();
    const walk = (nodes: Category[]) => {
      for (const n of nodes) {
        map.set(n.id, n);
        if (n.children?.length) walk(n.children);
      }
    };
    walk(categories);
    return map;
  }, [categories]);
  const category = byId.get(categoryId) ?? null;
  // Null until a category is chosen. It used to default to "rental", which
  // silently re-filed an edited listing whose category_id was null.
  const type: ListingType | null = category?.type ?? editing?.type ?? null;
  const isGoods = type === "goods";

  // Goods can be sold at a price or auctioned to the highest bidder. A lot that
  // is already running is frozen: bidders bid on what they saw.
  const editingAuction = editing?.auction ?? null;
  // HƏRRAC (disabled): only the sale-mode choice read this.
  // const auctionLocked =
  //   !!editingAuction && editingAuction.status !== "draft" &&
  //   ["scheduled", "live", "sold", "reserve_not_met"].includes(editingAuction.status);
  // HƏRRAC (disabled): always fixed-price; restore `editing?.sale_mode ?? "fixed"`.
  const [saleMode, setSaleMode] = useState<SaleMode>("fixed");
  const isAuction = isGoods && saleMode === "auction";
  const [lotGrade, setLotGrade] = useState<LotGrade>(editing?.lot_grade ?? "reparable");
  // A lot filed into a dated sale closes with the sale, so it is not asked
  // for a run length of its own.
  const [eventId, setEventId] = useState<string>(
    editing?.auction?.status && editing.auction.status !== "draft" ? "" : "",
  );
  const inSale = isAuction && eventId !== "";

  const [photoUrl, setPhotoUrl] = useState<string>(editing?.photo_url ?? "");
  const [videoUrl, setVideoUrl] = useState<string>(editing?.video_url ?? "");
  // The dialog's state is seeded once at page mount and the opener never
  // unmounts, so without this a reopened dialog still held the last session's
  // step and pick. The uncontrolled inputs live in the portal, which does
  // unmount, so their defaultValues re-apply on their own.
  useEffect(() => {
    if (!open) return;
    setStep(1);
    setError(null);
    setSummary([]);
    setCategoryId(editing?.category_id ?? 0);
    setPhotoUrl(editing?.photo_url ?? "");
    setVideoUrl(editing?.video_url ?? "");
    setUnitMode(editing?.unit ? (UNIT_OPTIONS.includes(editing.unit) ? editing.unit : "other") : "");
    setSaleMode("fixed"); // HƏRRAC (disabled): restore `editing?.sale_mode ?? "fixed"`.
    setLotGrade(editing?.lot_grade ?? "reparable");
    setEventId("");
    setCity(initialCity(cities, editing, defaultRegion));
  }, [open, editing, cities, defaultRegion]);
  const editHp =
    typeof editing?.attributes?.horsepower === "number"
      ? (editing.attributes.horsepower as number)
      : undefined;
  /** An attribute of the listing being edited, as a form default. */
  const attr = (key: string): string | number | undefined => {
    const v = editing?.attributes?.[key];
    return typeof v === "string" || typeof v === "number" ? v : undefined;
  };
  const condition = (editing?.attributes?.condition ?? {}) as Record<string, string>;

  function onSubmit(formData: FormData) {
    // The wizard's "next" and the submit button share the same spot, so a tap
    // landing mid-render could otherwise post the form from an earlier step.
    // The confirm step is the only place a submit is legitimate.
    if (step !== 4 || !armed || pending) return;
    start(async () => {
      const r = isEdit
        ? await editTractorAction(editing!.id, formData)
        : await addTractorAction(formData);
      if (!r.ok) setError(r.message);
      else {
        setOpen(false);
        router.refresh();
      }
    });
  }

  return (
    <>
      {trigger === "fab" ? (
        <Fab onClick={() => setOpen(true)} label={t.home.postListing} />
      ) : (
        <button
          onClick={() => setOpen(true)}
          className={trigger === "outline" ? "btn btn-outline" : "btn btn-primary"}
        >
          {isEdit ? t.owner.fleet.edit : t.owner.fleet.add}
        </button>
      )}
      {/* Portal into document.body so the modal never inherits a parent's
          styling. Only once mounted: with ?new=1 it starts open, and the
          server has no document. */}
      {open && mounted && createPortal(
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="animate-pop w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-3xl bg-[var(--card)] shadow-2xl ring-1 ring-black/5 flex flex-col">
            {/* Green header band, same voice as the page heroes. */}
            <div className="hero-panel px-6 py-5 flex items-center justify-between shrink-0">
              <div className="relative z-10">
                <h3 className="text-lg font-extrabold tracking-tight">
                  {isEdit ? t.owner.fleet.editTitle : t.owner.fleet.dialogTitle}
                </h3>
                <p className="text-xs text-white/75 mt-0.5">{type ? tListingType(t, type) : t.owner.fleet.stepWhat}</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="relative z-10 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25 transition-colors"
                aria-label={t.common.cancel}
              >
                ✕
              </button>
            </div>

            {/* The form is the flex column: fields scroll, the footer does not.
                It used to be a translucent `sticky` bar inside the scroller,
                so content showed through it and left dead space below. */}
            <form ref={formRef} action={onSubmit} className="flex min-h-0 flex-1 flex-col">
              <div className="min-h-0 flex-1 overflow-auto px-6 py-5 space-y-5">
                {/* Progress + the step's name, mirroring the app's StepDots. */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <span
                        key={n}
                        className={`h-2 rounded-full transition-all ${
                          n === step ? "w-6 bg-[var(--primary)]" : n < step ? "w-2 bg-[var(--primary)]" : "w-2 bg-[var(--border)]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-sm font-bold">{stepTitles[step - 1]}</span>
                </div>

              {/* Hidden type, derived from the selected category. */}
              <input type="hidden" name="type" value={type ?? ""} />
              {/* photo_url / video_url are set by the media fields below. */}
              <input type="hidden" name="photo_url" value={photoUrl} />
              <input type="hidden" name="video_url" value={videoUrl} />

              {/* Drill-down taxonomy picker (mirrors mobile); the picked id
                  travels in a hidden field since the picker isn't a select. */}
              <input type="hidden" name="category_id" value={categoryId} />
              <input type="hidden" name="sale_mode" value={isAuction ? "auction" : "fixed"} />
              <input type="hidden" name="lot_grade" value={isAuction ? lotGrade : ""} />
              <input type="hidden" name="auction_event_id" value={inSale ? eventId : ""} />
              {/* The place, plus its point for located listings. Goods stay
                  unpinned so "nearby" searches keep listing them. */}
              <input type="hidden" name="city" value={city?.slug ?? ""} />
              <input type="hidden" name="current_lat" value={!isGoods && city ? city.lat : ""} />
              <input type="hidden" name="current_lng" value={!isGoods && city ? city.lng : ""} />
              <div className={step === 1 ? "space-y-5" : "hidden"}>
                <Labeled label={t.owner.fleet.categoryLabel}>
                  <CategoryPicker
                    categories={categories}
                    selectedId={categoryId || null}
                    onPick={(c) => setCategoryId(c.id)}
                  />
                </Labeled>
              </div>

              <div className={step === 2 ? "space-y-5" : "hidden"}>
              <Input
                name="title"
                label={t.owner.fleet.titleLabel}
                required
                placeholder={t.owner.fleet.titlePh}
                defaultValue={editing?.title}
              />

              <ImageField
                t={t}
                value={photoUrl}
                onChange={setPhotoUrl}
                onUpload={uploadImageAction}
              />

              <VideoField
                t={t}
                value={videoUrl}
                onChange={setVideoUrl}
                onUpload={uploadVideoAction}
              />

              <Labeled label={t.owner.fleet.descLabel}>
                <textarea
                  name="description"
                  className="input min-h-[72px]"
                  placeholder={t.common.optional}
                  defaultValue={editing?.description ?? undefined}
                />
              </Labeled>
              </div>

              <div className={step === 3 ? "space-y-5" : "hidden"}>
              {/* Goods can be sold at a price or auctioned. Rentals and services
                  are always priced, so the choice only shows for goods. */}
              {/* HƏRRAC (disabled): the fixed / auction choice. Uncomment to bring it back.
              {isGoods && (
                <div>
                  <span className="mb-1.5 block text-sm font-semibold">{t.auction.form.saleMode}</span>
                  <div className="grid grid-cols-2 gap-2">
                    {(["fixed", "auction"] as SaleMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        disabled={auctionLocked}
                        onClick={() => setSaleMode(m)}
                        className={`rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-50 ${
                          saleMode === m
                            ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                            : "border-[var(--border)] hover:bg-[var(--border-soft)]"
                        }`}
                      >
                        <span className="block text-sm font-semibold">
                          {m === "auction" ? t.auction.form.auction : t.auction.form.fixed}
                        </span>
                        {m === "auction" && (
                          <span className="block text-[11px] text-[var(--muted)]">{t.auction.form.auctionHint}</span>
                        )}
                      </button>
                    ))}
                  </div>
                  {auctionLocked && (
                    <p className="mt-2 text-[11px] text-[var(--danger)]">{t.auction.form.lockedNote}</p>
                  )}
                </div>
              )}
              */}

              {isAuction && (
                <div className="space-y-4">
                  <LotGradeField t={t} value={lotGrade} onChange={setLotGrade} />
                  <AuctionFields
                    t={t}
                    sales={sales}
                    eventId={eventId}
                    onEventChange={setEventId}
                    defaults={{
                      starting_price: editingAuction?.starting_price ?? null,
                      reserve_price: editingAuction?.reserve_price ?? null,
                      buy_now_price: editing?.auction?.buy_now_price ?? null,
                      duration_days: editingAuction?.duration_days ?? null,
                      scheduled_start_at: editingAuction?.scheduled_start_at ?? null,
                    }}
                    startsNote={t.auction.form.startsAfterApproval}
                  />
                </div>
              )}

              {isAuction && <ConditionReport t={t} attr={attr} condition={condition} />}

              <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${isAuction ? "hidden" : ""}`}>
                <Input
                  name="price"
                  label={t.owner.fleet.priceLabel}
                  type="number"
                  step="0.01"
                  min={0}
                  defaultValue={editing?.price ?? undefined}
                />
                <Labeled label={t.owner.fleet.priceUnitLabel}>
                  <select
                    name="price_unit"
                    defaultValue={
                      (isEdit && categoryId === editing?.category_id
                        ? editing?.price_unit
                        : null) ??
                      category?.default_price_unit ??
                      "per_hour"
                    }
                    key={`${category?.id ?? "none"}-${
                      isEdit && categoryId === editing?.category_id
                        ? editing?.price_unit
                        : ""
                    }`}
                    className="input"
                  >
                    {PRICE_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {tPriceUnitOption(t, u)}
                      </option>
                    ))}
                  </select>
                </Labeled>
                <Labeled label={t.owner.fleet.statusLabel}>
                  <select
                    name="status"
                    defaultValue={editing?.status ?? "available"}
                    className="input"
                  >
                    <option value="available">{t.status.available}</option>
                    <option value="busy">{t.status.busy}</option>
                    <option value="maintenance">{t.status.maintenance}</option>
                    <option value="inactive">{t.status.inactive}</option>
                  </select>
                </Labeled>
              </div>

              {cities.length > 0 && (
                <div className="border-t border-[var(--border)] pt-5">
                  {/* Not <Labeled>: a <label> around the list and the locate
                      button would re-focus the input on every click inside. */}
                  <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                    {isGoods ? t.cityPicker.goodsLabel : t.cityPicker.label}
                  </span>
                  <CityPicker cities={cities} value={city} onChange={setCity} invalid={!!error && cityMissing} />
                </div>
              )}

              {isGoods ? (
                <div className="border-t border-[var(--border)] pt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Input
                    name="quantity_available"
                    label={t.owner.fleet.quantityLabel}
                    type="number"
                    step="1"
                    min={0}
                    defaultValue={editing?.quantity_available ?? undefined}
                  />
                  <Labeled label={t.owner.fleet.unitLabel}>
                    <select
                      value={unitMode}
                      onChange={(e) => setUnitMode(e.target.value)}
                      name={unitMode === "other" ? undefined : "unit"}
                      className="input"
                    >
                      <option value="">–</option>
                      {UNIT_OPTIONS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                      <option value="other">{t.owner.fleet.unitOther}</option>
                    </select>
                    {unitMode === "other" && (
                      <input
                        name="unit"
                        maxLength={32}
                        autoFocus
                        placeholder={t.owner.fleet.unitOtherPlaceholder}
                        defaultValue={editing?.unit && !UNIT_OPTIONS.includes(editing.unit) ? editing.unit : ""}
                        className="input mt-2"
                      />
                    )}
                  </Labeled>
                </div>
              ) : (
                <div className="border-t border-[var(--border)] pt-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      name="service_radius_km"
                      label={t.owner.fleet.radiusLabel}
                      type="number"
                      min={1}
                      max={500}
                      defaultValue={editing?.location.service_radius_km ?? undefined}
                    />
                  </div>
                  {type === "rental" && (
                    <Input
                      name="horsepower"
                      label={t.owner.fleet.hpLabel}
                      type="number"
                      min={10}
                      max={800}
                      defaultValue={editHp}
                    />
                  )}
                </div>
              )}

              </div>

              {/* Confirm: a recap read straight off the form, so what they
                  approve is exactly what gets submitted. */}
              <div className={step === 4 ? "space-y-3" : "hidden"}>
                <dl className="rounded-2xl border border-[var(--border)] divide-y">
                  {summary.map((row) => (
                    <div key={row.label} className="flex items-start justify-between gap-4 px-4 py-2.5">
                      <dt className="text-sm text-[var(--muted)]">{row.label}</dt>
                      <dd className="text-sm font-semibold text-right break-words max-w-[60%]">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-sm text-[var(--red)]">
                  {error}
                </div>
              )}

              </div>

              <div className="shrink-0 px-6 py-4 bg-[var(--card)] border-t border-[var(--border)] flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => (step === 1 ? setOpen(false) : setStep(step - 1))}
                  className="btn btn-outline"
                >
                  {step === 1 ? t.common.cancel : t.common.back}
                </button>
                {step < 4 ? (
                  <button type="button" onClick={goNext} disabled={!canAdvance} className="btn btn-primary disabled:opacity-50">
                    {t.common.next}
                  </button>
                ) : (
                <button type="submit" disabled={pending || !armed} className="btn btn-primary disabled:opacity-50">
                  {pending
                    ? isEdit
                      ? t.owner.fleet.saving
                      : t.owner.fleet.submitting
                    : isEdit
                    ? t.owner.fleet.save
                    : t.owner.fleet.add}
                </button>
                )}
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

function VideoField({
  t,
  value,
  onChange,
  onUpload,
}: {
  t: ReturnType<typeof useT>;
  value: string;
  onChange: (url: string) => void;
  onUpload: (formData: FormData) => Promise<
    { ok: true; url: string } | { ok: false; message: string }
  >;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleFile(file: File) {
    setErr(null);
    // A video cannot be shrunk in the browser the way a photo can, and the
    // upload transport refuses a body past UPLOAD_BODY_LIMIT_BYTES. Say so
    // plainly instead of letting the request fail and take the page with it.
    if (file.size > UPLOAD_BODY_LIMIT_BYTES) {
      setErr(t.owner.fleet.videoTooLarge(humanSize(UPLOAD_BODY_LIMIT_BYTES)));
      if (fileRef.current) fileRef.current.value = "";
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const r = await onUpload(fd);
      if (r.ok) onChange(r.url);
      else setErr(r.message);
    } catch {
      setErr(t.owner.fleet.uploadFailed);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
        {t.owner.fleet.videoLabel}
      </span>
      <div className="flex items-start gap-3">
        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-black/5">
          {value ? (
            <video src={value} className="h-full w-full object-cover" muted playsInline />
          ) : (
            <span className="px-1 text-center text-[10px] text-[var(--muted)]">
              {t.owner.fleet.videoNone}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="btn btn-outline btn-sm disabled:opacity-50"
            >
              {uploading ? t.owner.fleet.videoUploading : t.owner.fleet.videoUpload}
            </button>
            {value && (
              <button type="button" onClick={() => onChange("")} className="btn btn-ghost btn-sm">
                {t.owner.fleet.videoRemove}
              </button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFile(f);
            }}
          />
          <p className="text-[11px] text-[var(--muted)]">{t.owner.fleet.videoHint}</p>
          {err && <p className="text-[11px] text-[var(--danger)]">{err}</p>}
        </div>
      </div>
    </div>
  );
}

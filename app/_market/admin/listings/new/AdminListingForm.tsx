"use client";

/**
 * Staff posting stock: one page, one submit. Deliberately not the member
 * wizard - an admin entering inventory wants a form, not four gated steps with
 * a confirm summary, and the wizard posts to the member endpoint.
 *
 * The intricate auction blocks are shared with the wizard so the two cannot
 * drift from StoreListingRequest's rules.
 */

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CategoryPicker } from "@/components/CategoryPicker";
import { CityPicker, type CityValue } from "@/components/CityPicker";
import { useT } from "@/components/LocaleProvider";
import { Card } from "@/components/ui";
import {
  AuctionFields,
  ConditionReport,
  ImageField,
  Input,
  Labeled,
  LotGradeField,
} from "@/components/listing-form/fields";
import { createAdminListingAction } from "../actions";
import { uploadImageAction } from "@/app/_market/listings/actions";
import { tListingType, tPriceUnitOption } from "@/lib/i18n";
import type { AuctionEvent, Category, ListingType, LotGrade, PriceUnit, SaleMode, User } from "@/lib/api-types";
import type { City } from "@/lib/cities";

const LISTING_TYPES: ListingType[] = ["rental", "service", "goods"];
const PRICE_UNITS: PriceUnit[] = ["per_hour", "per_day", "per_hectare", "per_trip", "per_item", "per_kg"];
const UNIT_OPTIONS = ["kq", "ton", "litr", "ədəd", "kisə"];

export function AdminListingForm({
  categories,
  cities = [],
  sales,
  members,
  initialSaleId,
}: {
  categories: Category[];
  /** Places a listing can be in. Optional here: stock is often Fermachi's own yard. */
  cities?: City[];
  sales: AuctionEvent[];
  /** Members an admin can post on behalf of. Empty picks Fermachi. */
  members: User[];
  /** Opened from a sale's "Lot əlavə et": start as a lot already filed into it. */
  initialSaleId?: number;
}) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [categoryId, setCategoryId] = useState<number>(0);
  const [type, setType] = useState<ListingType>("goods");
  // HƏRRAC (disabled): always fixed-price; restore `[saleMode, setSaleMode]` and `initialSaleId ? "auction" : "fixed"`.
  const [saleMode] = useState<SaleMode>("fixed");
  const [lotGrade, setLotGrade] = useState<LotGrade>("reparable");
  const [eventId, setEventId] = useState(initialSaleId ? String(initialSaleId) : "");
  const [unit, setUnit] = useState(UNIT_OPTIONS[0]);
  const [photoUrl, setPhotoUrl] = useState("");
  const [city, setCity] = useState<CityValue | null>(null);

  const isGoods = type === "goods";
  const isAuction = isGoods && saleMode === "auction";

  function onSubmit(formData: FormData) {
    setError(null);
    start(async () => {
      const res = await createAdminListingAction(formData);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.push("/admin/listings?status=approved");
      router.refresh();
    });
  }

  return (
    <form action={onSubmit} className="space-y-5">
      {/* React state carried into the FormData. */}
      <input type="hidden" name="type" value={type} />
      <input type="hidden" name="category_id" value={categoryId || ""} />
      <input type="hidden" name="sale_mode" value={isAuction ? "auction" : "fixed"} />
      <input type="hidden" name="lot_grade" value={isAuction ? lotGrade : ""} />
      <input type="hidden" name="auction_event_id" value={isAuction && eventId ? eventId : ""} />

      <Card className="p-4 space-y-4">
        <Labeled label={t.auction.form.seller}>
          <select name="provider_id" className="input" defaultValue="">
            <option value="">{t.auction.form.sellerHouse}</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
                {m.phone ? ` · ${m.phone}` : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-[11px] text-[var(--muted)]">{t.auction.form.sellerHint}</p>
        </Labeled>
      </Card>

      <Card className="p-4 space-y-4">
        <Labeled label={t.owner.fleet.typeLabel}>
          <div className="grid grid-cols-3 gap-2">
            {LISTING_TYPES.map((lt) => (
              <button
                key={lt}
                type="button"
                onClick={() => setType(lt)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                  type === lt
                    ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                    : "border-[var(--border)] hover:bg-[var(--border-soft)]"
                }`}
              >
                {tListingType(t, lt)}
              </button>
            ))}
          </div>
        </Labeled>

        <Labeled label={t.owner.fleet.categoryLabel}>
          <CategoryPicker categories={categories} selectedId={categoryId || null} onPick={(c) => setCategoryId(c.id)} />
        </Labeled>

        <Input name="title" label={t.owner.fleet.titleLabel} required placeholder={t.owner.fleet.titlePh} />

        <Labeled label={t.owner.fleet.descLabel}>
          <textarea name="description" className="input min-h-[72px]" placeholder={t.common.optional} />
        </Labeled>

        {cities.length > 0 && (
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
              {(isGoods ? t.cityPicker.goodsLabel : t.cityPicker.label).replace(" *", "")}
            </span>
            <CityPicker cities={cities} value={city} onChange={setCity} />
            <input type="hidden" name="city" value={city?.slug ?? ""} />
            <input type="hidden" name="current_lat" value={!isGoods && city ? city.lat : ""} />
            <input type="hidden" name="current_lng" value={!isGoods && city ? city.lng : ""} />
          </div>
        )}

        <input type="hidden" name="photo_url" value={photoUrl} />
        <ImageField t={t} value={photoUrl} onChange={setPhotoUrl} onUpload={uploadImageAction} />
      </Card>

      {isGoods && (
        <Card className="p-4 space-y-4">
          {/* HƏRRAC (disabled): the fixed / auction choice. Uncomment to bring it back.
          <Labeled label={t.auction.form.saleMode}>
            <div className="grid grid-cols-2 gap-2">
              {(["fixed", "auction"] as SaleMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSaleMode(m)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                    saleMode === m
                      ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                      : "border-[var(--border)] hover:bg-[var(--border-soft)]"
                  }`}
                >
                  {m === "fixed" ? t.auction.form.fixed : t.auction.form.auction}
                </button>
              ))}
            </div>
            {isAuction && <p className="mt-1 text-[11px] text-[var(--muted)]">{t.auction.form.auctionHint}</p>}
          </Labeled>
          */}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              name="quantity_available"
              label={t.owner.fleet.quantityLabel.replace(" *", "")}
              type="number"
              step="0.01"
              min={0}
              defaultValue={isAuction ? 1 : undefined}
            />
            <Labeled label={t.owner.fleet.unitLabel}>
              <select name="unit" value={unit} onChange={(e) => setUnit(e.target.value)} className="input">
                {UNIT_OPTIONS.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </Labeled>
          </div>
        </Card>
      )}

      {isAuction ? (
        <>
          <Card className="p-4">
            <LotGradeField t={t} value={lotGrade} onChange={setLotGrade} />
          </Card>
          <AuctionFields
            t={t}
            sales={sales}
            eventId={eventId}
            onEventChange={setEventId}
            startsNote={t.auction.form.startsNow}
          />
          <ConditionReport t={t} attr={() => undefined} condition={{}} />
        </>
      ) : (
        <Card className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input name="price" label={t.owner.fleet.priceLabel} type="number" step="0.01" min={0} />
            <Labeled label={t.owner.fleet.priceUnitLabel}>
              <select name="price_unit" className="input" defaultValue="per_kg">
                {PRICE_UNITS.map((u) => (
                  <option key={u} value={u}>
                    {tPriceUnitOption(t, u)}
                  </option>
                ))}
              </select>
            </Labeled>
          </div>
        </Card>
      )}

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}

      <div className="flex justify-end gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => router.back()}>
          {t.common.cancel}
        </button>
        <button type="submit" className="btn btn-primary" disabled={pending || !categoryId}>
          {pending ? t.owner.fleet.saving : t.auction.form.submit}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Card, CardHeader } from "@/components/ui";
import { CategoryField, findCategoryPath } from "@/components/CategoryField";
import { DateTimePicker } from "@/components/DateTimePicker";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDateTime } from "@/lib/format";
import { tService } from "@/lib/i18n";
import { submitOpenRequest } from "./actions";
import type { Category, Farm } from "@/lib/api-types";

const FarmMap = dynamic(() => import("@/components/FarmMap").then((m) => m.FarmMap), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[280px] rounded-xl border border-[var(--border)] bg-[#eef1ea] animate-pulse" />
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

export function RequestForm({
  farms,
  categories,
}: {
  farms: Farm[];
  categories: Category[];
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  // 0 = not chosen. Both used to start on the first row, so a request could go
  // out for a category and a field nobody picked.
  const [categoryId, setCategoryId] = useState<number>(0);
  const [locMode, setLocMode] = useState<"farm" | "pin">(farms.length ? "farm" : "pin");
  const [farmId, setFarmId] = useState<number>(farms.length === 1 ? farms[0].id : 0);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [when, setWhen] = useState(DEFAULT_WHEN());
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Resolve the picked node anywhere in the tree (root, branch or leaf), so its
  // type drives the goods/quantity logic no matter how deep it sits.
  const category = useMemo(() => {
    const path = findCategoryPath(categories, categoryId || null);
    return path.length ? path[path.length - 1] : null;
  }, [categories, categoryId]);
  const farm = useMemo(() => farms.find((f) => f.id === farmId) ?? null, [farms, farmId]);
  const isGoods = category?.type === "goods";

  function resolveLocation(): { lat: number; lng: number; address: string | null } | null {
    if (locMode === "farm" && farm) {
      return { lat: farm.latitude, lng: farm.longitude, address: farm.address ?? null };
    }
    if (locMode === "pin" && pin) {
      return { lat: pin.lat, lng: pin.lng, address: null };
    }
    return null;
  }

  function onSubmit() {
    setError(null);
    if (!category) {
      setError(t.request.pickCategoryErr);
      return;
    }
    const loc = resolveLocation();
    if (!loc) {
      setError(t.request.pickLocationErr);
      return;
    }
    startTransition(async () => {
      const res = await submitOpenRequest({
        category_id: category.id,
        farm_id: locMode === "farm" && farm ? farm.id : null,
        location_lat: loc.lat,
        location_lng: loc.lng,
        location_address: loc.address,
        scheduled_for: isGoods ? null : new Date(when).toISOString(),
        quantity: isGoods ? quantity : null,
        notes: notes || null,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      router.push(`/farmer/bookings/${res.bookingId}`);
    });
  }

  return (
    <div className="grid lg:grid-cols-[1fr_360px] gap-4">
      <div className="space-y-4">
        <Card>
          <CardHeader title={t.request.category} subtitle={t.request.subtitle} />
          <div className="p-5 space-y-4">
            <label className="block">
              <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.request.category}
              </span>
              <div className="mt-1.5">
                <CategoryField
                  categories={categories}
                  value={categoryId || null}
                  onChange={(id) => setCategoryId(id ?? 0)}
                  placeholder={t.request.category}
                />
              </div>
            </label>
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
                  onChange={(e) => setFarmId(Number(e.target.value))}
                >
                  {farmId === 0 && <option value={0}>{t.common.choose}</option>}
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
                <FarmMap
                  mode="point"
                  height={280}
                  initialPoint={pin}
                  onPoint={setPin}
                />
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
          <CardHeader title={t.farmer.book.step2} />
          <div className="p-5 grid sm:grid-cols-2 gap-4">
            {isGoods ? (
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.request.quantity}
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
            ) : (
              <div>
                <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                  {t.request.date}
                </label>
                <DateTimePicker value={when} onChange={setWhen} />
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
                {t.request.notes}
              </label>
              <textarea
                className="input mt-1.5 min-h-[80px]"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t.request.notesPh}
              />
            </div>
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader title={t.farmer.book.step3} />
          <div className="p-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.request.category}</span>
              <span className="font-medium text-right">
                {category ? tService(t, category.slug, category.name) : "–"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">{t.request.locationTitle}</span>
              <span className="font-medium text-right">
                {locMode === "farm" ? farm?.name ?? "–" : pin ? t.request.pickedPoint : t.request.noLocation}
              </span>
            </div>
            {isGoods ? (
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.request.quantity}</span>
                <span className="font-medium">{quantity}</span>
              </div>
            ) : (
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">{t.request.date}</span>
                <span className="font-medium">
                  {when ? fmtDateTime(new Date(when).toISOString(), locale) : "–"}
                </span>
              </div>
            )}
            {error && (
              <div className="p-3 rounded-lg bg-[#fbe1de] border border-[#f4b9b1] text-xs text-[#8a2418]">
                {error}
              </div>
            )}
            <button
              onClick={onSubmit}
              disabled={pending || !category}
              title={category ? undefined : t.request.pickCategoryErr}
              className="btn btn-primary w-full mt-3 disabled:opacity-50"
            >
              {pending ? t.request.submitting : t.request.submit}
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}

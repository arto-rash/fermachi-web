"use client";

/**
 * Staff fixing a lot after it is up.
 *
 * Only the fields that are actually wrong on stock loaded from a supplier's
 * sheet: the photograph, the name, and which market the lot is in. Price,
 * duration and the run counter are deliberately absent, because those are the
 * terms a bidder reads, not a description of the machine.
 *
 * Cropping writes a new file and keeps the source in `originals`, so a crop can
 * be reopened and widened, or thrown away entirely, without the picture
 * degrading through repeated re-encoding.
 */

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { ImageCropper, type AspectOption } from "@/components/ImageCropper";
import { LotGradeField } from "@/components/listing-form/fields";
import { shrinkImage } from "@/lib/image-resize";
import type { Crop } from "@/lib/banner";
import type { Listing, LotGrade } from "@/lib/api-types";
import { cropLotPhotoAction, saveLotAction, uploadLotPhotoAction } from "./actions";

/** The shapes a lot photo is framed to. 4:3 first: it is what the cards want. */
const ASPECTS: AspectOption[] = [
  { key: "4:3", label: "4:3", value: 4 / 3 },
  { key: "1:1", label: "1:1", value: 1 },
  { key: "16:9", label: "16:9", value: 16 / 9 },
];

export function LotEditor({
  auctionId,
  listing,
  frozen,
}: {
  auctionId: number;
  listing: Listing;
  frozen: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  const [title, setTitle] = useState(listing.title);
  const [description, setDescription] = useState(listing.description ?? "");
  const [grade, setGrade] = useState<LotGrade>((listing.lot_grade as LotGrade) ?? "parts");
  const [photos, setPhotos] = useState<string[]>(listing.photos ?? []);
  // Parallel to photos: the picture each one was cropped from, or itself.
  const [originals, setOriginals] = useState<string[]>(
    (listing.photos ?? []).map((p, i) => listing.photos_original?.[i] || p),
  );

  const [cropping, setCropping] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function replaceAt(i: number, photo: string, original: string) {
    setPhotos((prev) => prev.map((p, n) => (n === i ? photo : p)));
    setOriginals((prev) => prev.map((p, n) => (n === i ? original : p)));
  }

  async function addFile(file: File) {
    setError(null);
    setBusy(true);
    try {
      const fd = new FormData();
      // Phone photos run to several MB; the upload transport caps below that.
      fd.append("file", await shrinkImage(file));
      const r = await uploadLotPhotoAction(fd);
      if (!r.ok) setError(r.message);
      else {
        setPhotos((prev) => [...prev, r.url]);
        setOriginals((prev) => [...prev, r.url]);
        setSaved(false);
      }
    } catch {
      setError(t.owner.fleet.uploadFailed);
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function applyCrop(crop: Crop) {
    const i = cropping;
    setCropping(null);
    if (i == null) return;
    setError(null);
    setBusy(true);
    const r = await cropLotPhotoAction(originals[i], crop);
    setBusy(false);
    if (!r.ok) setError(r.message);
    else {
      replaceAt(i, r.url, originals[i]);
      setSaved(false);
    }
  }

  function save() {
    setError(null);
    setSaved(false);
    start(async () => {
      const r = await saveLotAction(auctionId, listing.id, {
        title,
        description,
        lot_grade: grade,
        photos,
        originals,
      });
      if (!r.ok) setError(r.message);
      else {
        setSaved(true);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {frozen && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--red)]">
          {t.auction.form.frozen}
        </div>
      )}

      <div className="card p-5 space-y-4">
        <label className="block">
          <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
            {t.owner.fleet.titleLabel}
          </span>
          <input
            className="input mt-1.5"
            value={title}
            disabled={frozen}
            onChange={(e) => {
              setTitle(e.target.value);
              setSaved(false);
            }}
          />
        </label>

        <label className="block">
          <span className="text-xs uppercase tracking-wide text-[var(--muted)] font-medium">
            {t.owner.fleet.descLabel}
          </span>
          <textarea
            className="input mt-1.5 min-h-24"
            value={description}
            disabled={frozen}
            onChange={(e) => {
              setDescription(e.target.value);
              setSaved(false);
            }}
          />
        </label>

        <LotGradeField
          t={t}
          value={grade}
          onChange={(g) => {
            if (frozen) return;
            setGrade(g);
            setSaved(false);
          }}
        />
      </div>

      <div className="card p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">{t.auction.form.photos}</span>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={frozen || busy || photos.length >= 8}
            className="btn btn-outline btn-sm disabled:opacity-50"
          >
            {t.auction.form.photoAdd}
          </button>
        </div>

        {photos.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">{t.auction.form.photoEmpty}</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((url, i) => (
              <div key={`${url}-${i}`} className="overflow-hidden rounded-xl border border-[var(--border)]">
                <div className="aspect-[4/3] bg-[var(--border-soft)]">
                  {/* Plain <img> on purpose – avoids next/image remote-host config. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </div>
                <div className="flex flex-wrap gap-1 p-2">
                  <button
                    type="button"
                    onClick={() => setCropping(i)}
                    disabled={frozen || busy}
                    className="btn btn-ghost btn-sm disabled:opacity-50"
                  >
                    {t.auction.form.photoCrop}
                  </button>
                  {photos[i] !== originals[i] && (
                    <button
                      type="button"
                      onClick={() => {
                        replaceAt(i, originals[i], originals[i]);
                        setSaved(false);
                      }}
                      disabled={frozen || busy}
                      className="btn btn-ghost btn-sm disabled:opacity-50"
                    >
                      {t.auction.form.photoRestore}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setPhotos((prev) => prev.filter((_, n) => n !== i));
                      setOriginals((prev) => prev.filter((_, n) => n !== i));
                      setSaved(false);
                    }}
                    disabled={frozen || busy}
                    className="btn btn-ghost btn-sm text-[var(--danger)] disabled:opacity-50"
                  >
                    {t.auction.form.photoRemove}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void addFile(f);
          }}
        />
      </div>

      {error && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-4 py-3 text-sm text-[var(--red)]">{error}</div>
      )}
      {saved && !error && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--primary)_30%,transparent)] bg-[var(--primary-soft)] px-4 py-3 text-sm text-[var(--primary)]">
          {t.auction.form.saved}
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={save}
          disabled={frozen || pending || busy || !title.trim()}
          className="btn btn-primary disabled:opacity-50"
        >
          {pending ? t.profile.saving : t.common.save}
        </button>
      </div>

      {cropping != null && (
        <ImageCropper
          url={originals[cropping]}
          aspects={ASPECTS}
          labels={{
            title: t.owner.fleet.cropTitle,
            hint: t.owner.fleet.cropHint,
            shape: t.owner.fleet.cropShape,
            zoom: t.owner.fleet.cropZoom,
            reset: t.owner.fleet.cropReset,
            cancel: t.common.cancel,
            confirm: t.owner.fleet.cropConfirm,
          }}
          onCancel={() => setCropping(null)}
          onCropped={(crop) => void applyCrop(crop)}
        />
      )}
    </div>
  );
}

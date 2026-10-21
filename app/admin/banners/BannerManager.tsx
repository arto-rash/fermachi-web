"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import type { Banner, BannerInput } from "@/lib/api-types";
import { ImageCropper, type AspectOption } from "@/components/ImageCropper";
import {
  BANNER_ASPECT,
  bannerMaxWidth,
  bannerNeedsReframe,
  cropStyle,
  type Crop,
} from "@/lib/banner";
import { readImageSize } from "@/lib/image-resize";
import { shrinkImage } from "@/lib/image-resize";
import {
  createBannerAction,
  deleteBannerAction,
  updateBannerAction,
  uploadBannerImageAction,
} from "./actions";

type Draft = {
  id: number | null;
  title: string;
  /** Lay the title over the picture; off for artwork with its own headline. */
  show_title: boolean;
  image_url: string;
  image_width: number | null;
  image_height: number | null;
  /** Which part of the picture shows. Null means all of it. */
  crop: Crop | null;
  link_url: string;
  is_active: boolean;
  sort_order: number;
};

const emptyDraft = (): Draft => ({
  id: null,
  title: "",
  show_title: true,
  image_url: "",
  image_width: null,
  image_height: null,
  crop: null,
  link_url: "",
  is_active: true,
  sort_order: 0,
});

/** Admin CRUD for the dashboard promo carousel: upload an image, lay a title
 *  over it, point it at a link, order it, and toggle it on/off. */
export function BannerManager({ banners }: { banners: Banner[] }) {
  const t = useT();
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [pending, start] = useTransition();
  const [uploading, setUploading] = useState(false);
  // Set only when a picture is outside the allowed shapes and has to be
  // reframed; a banner that already fits uploads untouched.
  const [editing, setEditing] = useState<
    { file: File | null; url: string | null; aspects: AspectOption[]; crop: Crop | null } | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function editBanner(b: Banner) {
    setError(null);
    setDraft({
      id: b.id,
      title: b.title ?? "",
      show_title: b.show_title !== false,
      image_url: b.image_url,
      image_width: b.image_width ?? null,
      image_height: b.image_height ?? null,
      crop: b.crop ?? null,
      link_url: b.link_url ?? "",
      is_active: b.is_active,
      sort_order: b.sort_order,
    });
  }

  /**
   * Picking a file uploads the whole picture and then opens the editor. The
   * original is what gets stored, so the crop stays a decision that can be
   * revisited rather than something baked into the file.
   */
  async function handleFile(file: File) {
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
    setUploading(true);
    try {
      const { width, height } = await readImageSize(file);
      const fd = new FormData();
      // Scales the picture down if it is huge; never changes its proportions,
      // so the size recorded here stays true and the crop maths holds.
      fd.append("file", await shrinkImage(file));
      const r = await uploadBannerImageAction(fd);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setDraft((d) =>
        d ? { ...d, image_url: r.url, image_width: width, image_height: height, crop: null } : d,
      );
      setEditing({ file, url: null, aspects: shapeOptions(), crop: null });
    } catch {
      // Without this the rejection escapes to the error boundary and the whole
      // page reads "Səhifə yüklənmədi" over one oversized file.
      setError(t.owner.fleet.uploadFailed);
    } finally {
      setUploading(false);
    }
  }

  /** Clicking the picture reopens the editor on the stored original. */
  function reframe() {
    if (!draft?.image_url || !draft.image_width || !draft.image_height) return;
    setEditing({
      file: null,
      url: draft.image_url,
      aspects: shapeOptions(),
      crop: draft.crop,
    });
  }

  /**
   * Every banner is framed to one shape, so the carousel never letterboxes or
   * resizes between slides. The shape is fixed; only the framing is chosen.
   */
  function shapeOptions(): AspectOption[] {
    return [{ key: "standard", label: "16:9", value: BANNER_ASPECT }];
  }

  function save() {
    if (!draft) return;
    if (!draft.image_url) {
      setError(t.admin.banners.imageRequired);
      return;
    }
    const input: BannerInput = {
      title: draft.title.trim() || null,
      show_title: draft.show_title,
      image_url: draft.image_url,
      image_width: draft.image_width,
      image_height: draft.image_height,
      crop_x: draft.crop?.x ?? null,
      crop_y: draft.crop?.y ?? null,
      crop_w: draft.crop?.w ?? null,
      crop_h: draft.crop?.h ?? null,
      link_url: draft.link_url.trim() || null,
      is_active: draft.is_active,
      sort_order: Number(draft.sort_order) || 0,
    };
    start(async () => {
      const r =
        draft.id == null
          ? await createBannerAction(input)
          : await updateBannerAction(draft.id, input);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      setDraft(null);
      router.refresh();
    });
  }

  function toggleActive(b: Banner) {
    start(async () => {
      const r = await updateBannerAction(b.id, { is_active: !b.is_active });
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }

  function remove(b: Banner) {
    if (!confirm(t.admin.banners.deleteConfirm)) return;
    start(async () => {
      const r = await deleteBannerAction(b.id);
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {!draft && (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setError(null);
            setDraft(emptyDraft());
          }}
        >
          + {t.admin.banners.addNew}
        </button>
      )}

      {draft && (
        <div className="card p-5 space-y-4">
          <div className="space-y-2">
            <div className="text-sm font-medium">{t.admin.banners.image}</div>
            {draft.image_url && (
              <button
                type="button"
                onClick={reframe}
                title={t.owner.fleet.cropTitle}
                className="group relative block w-full max-w-md overflow-hidden rounded-xl border border-[var(--border)]"
                style={{ aspectRatio: String(BANNER_ASPECT), maxWidth: bannerMaxWidth(BANNER_ASPECT) }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={draft.image_url} alt="" style={cropStyle(draft.crop)} />
                {/* The picture is the control: clicking it reopens the editor. */}
                <span className="absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition group-hover:bg-black/35 group-hover:opacity-100">
                  <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold">
                    {t.owner.fleet.cropTitle}
                  </span>
                </span>
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
              }}
            />
            <button
              type="button"
              className="btn btn-outline"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? t.admin.banners.uploading : t.admin.banners.uploadImage}
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-sm font-medium">{t.admin.banners.titleLabel}</span>
            <input
              className="input"
              value={draft.title}
              placeholder={t.admin.banners.titlePlaceholder}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
          </label>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={draft.show_title}
              onChange={(e) => setDraft({ ...draft, show_title: e.target.checked })}
            />
            <span>
              <span className="block">{t.admin.banners.showTitle}</span>
              <span className="block text-xs text-[var(--muted)]">{t.admin.banners.showTitleHint}</span>
            </span>
          </label>

          <label className="block space-y-1">
            <span className="text-sm font-medium">{t.admin.banners.link}</span>
            <input
              className="input"
              value={draft.link_url}
              placeholder={t.admin.banners.linkPlaceholder}
              onChange={(e) => setDraft({ ...draft, link_url: e.target.value })}
            />
            <span className="text-xs text-[var(--muted)]">{t.admin.banners.linkHint}</span>
          </label>

          <div className="flex items-center gap-4 flex-wrap">
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
              />
              {t.admin.banners.active}
            </label>
            <label className="inline-flex items-center gap-2 text-sm">
              {t.admin.banners.order}
              <input
                type="number"
                className="input w-20"
                value={draft.sort_order}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
              />
            </label>
          </div>

          {error && <div className="text-sm text-[var(--danger)]">{error}</div>}

          <div className="flex gap-2">
            <button className="btn btn-primary" disabled={pending || uploading} onClick={save}>
              {pending
                ? t.admin.banners.saving
                : draft.id == null
                  ? t.admin.banners.create
                  : t.admin.banners.save}
            </button>
            <button
              className="btn btn-outline"
              disabled={pending}
              onClick={() => {
                setDraft(null);
                setError(null);
              }}
            >
              {t.admin.banners.cancel}
            </button>
          </div>
        </div>
      )}

      {banners.length === 0 && !draft ? (
        <div className="card p-10 text-center text-[var(--muted)]">{t.admin.banners.empty}</div>
      ) : (
        <div className="space-y-3">
          {banners.map((b) => (
            <div key={b.id} className="card p-3 flex items-center gap-4">
              <div className="relative h-16 w-28 shrink-0 rounded-lg overflow-hidden bg-[var(--border-soft)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{b.title || "–"}</div>
                <div className="text-xs text-[var(--muted)] truncate">{b.link_url || "–"}</div>
                <div className="mt-1 flex items-center gap-2">
                  {b.is_active ? (
                    <span className="badge badge-green">{t.admin.banners.active}</span>
                  ) : (
                    <span className="badge badge-gray">{t.admin.banners.inactiveTag}</span>
                  )}
                  {/* Framed before the shape was locked: shown trimmed until reframed. */}
                  {bannerNeedsReframe(b) && <span className="badge badge-amber">{t.admin.banners.needsReframe}</span>}
                  <span className="text-xs text-[var(--muted)]">
                    {t.admin.banners.order}: {b.sort_order}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  className="btn btn-sm btn-outline"
                  disabled={pending}
                  onClick={() => toggleActive(b)}
                >
                  {/* The button names what it does; the badge shows the state. */}
                  {b.is_active ? t.admin.banners.hide : t.admin.banners.show}
                </button>
                <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => editBanner(b)}>
                  {t.admin.banners.edit}
                </button>
                <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => remove(b)}>
                  {t.admin.banners.delete}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <ImageCropper
          file={editing.file}
          url={editing.url}
          initialCrop={editing.crop}
          aspects={editing.aspects}
          labels={{
            title: t.owner.fleet.cropTitle,
            hint: t.owner.fleet.cropHint,
            shape: t.owner.fleet.cropShape,
            zoom: t.owner.fleet.cropZoom,
            reset: t.owner.fleet.cropReset,
            cancel: t.common.cancel,
            confirm: t.owner.fleet.cropConfirm,
          }}
          onCancel={() => setEditing(null)}
          onCropped={(crop) => {
            setDraft((d) => (d ? { ...d, crop } : d));
            setEditing(null);
          }}
        />
      )}

    </div>
  );
}

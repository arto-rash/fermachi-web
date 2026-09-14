"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import type { Banner, BannerInput } from "@/lib/api-types";
import { ImageCropper } from "@/components/ImageCropper";
import { BANNER_ASPECT, BANNER_OUTPUT_HEIGHT, BANNER_OUTPUT_WIDTH } from "@/lib/banner";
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
  image_url: string;
  link_url: string;
  is_active: boolean;
  sort_order: number;
};

const emptyDraft = (): Draft => ({
  id: null,
  title: "",
  image_url: "",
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
  // The picked file, held while the admin frames it.
  const [toCrop, setToCrop] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function editBanner(b: Banner) {
    setError(null);
    setDraft({
      id: b.id,
      title: b.title ?? "",
      image_url: b.image_url,
      link_url: b.link_url ?? "",
      is_active: b.is_active,
      sort_order: b.sort_order,
    });
  }

  /** Picking a file opens the cropper; nothing uploads until it is framed. */
  function handleFile(file: File) {
    setError(null);
    setToCrop(file);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function upload(cropped: File) {
    setToCrop(null);
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      // The cropper already writes a modest JPEG, but a pass here keeps the
      // guarantee in one place for anything that skips it.
      fd.append("file", await shrinkImage(cropped));
      const r = await uploadBannerImageAction(fd);
      if (r.ok) setDraft((d) => (d ? { ...d, image_url: r.url } : d));
      else setError(r.message);
    } catch {
      // Without this the rejection escapes to the error boundary and the whole
      // page reads "Səhifə yüklənmədi" over one oversized file.
      setError(t.owner.fleet.uploadFailed);
    } finally {
      setUploading(false);
    }
  }

  function save() {
    if (!draft) return;
    if (!draft.image_url) {
      setError(t.admin.banners.imageRequired);
      return;
    }
    const input: BannerInput = {
      title: draft.title.trim() || null,
      image_url: draft.image_url,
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
              <div className="relative w-full max-w-md rounded-xl overflow-hidden border border-[var(--border)]" style={{ aspectRatio: String(BANNER_ASPECT) }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={draft.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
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
              <div className="relative h-16 w-28 shrink-0 rounded-lg overflow-hidden bg-[#eef1ea]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.image_url} alt="" className="absolute inset-0 h-full w-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{b.title || "–"}</div>
                <div className="text-xs text-[var(--muted)] truncate">{b.link_url || "–"}</div>
                <div className="mt-1 flex items-center gap-2">
                  {!b.is_active && <span className="badge badge-gray">{t.admin.banners.inactiveTag}</span>}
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
                  {b.is_active ? t.admin.banners.active : t.admin.banners.inactiveTag}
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

      {toCrop && (
        <ImageCropper
          file={toCrop}
          aspect={BANNER_ASPECT}
          outputWidth={BANNER_OUTPUT_WIDTH}
          outputHeight={BANNER_OUTPUT_HEIGHT}
          labels={{
            title: t.owner.fleet.cropTitle,
            hint: t.owner.fleet.cropHint,
            zoom: t.owner.fleet.cropZoom,
            cancel: t.common.cancel,
            confirm: t.owner.fleet.cropConfirm,
          }}
          onCancel={() => setToCrop(null)}
          onCropped={upload}
        />
      )}
    </div>
  );
}

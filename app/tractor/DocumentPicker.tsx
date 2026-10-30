"use client";

import { useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { shrinkImage } from "@/lib/image-resize";
import { uploadDocumentAction } from "./actions";

type TileProps = {
  /** Shown inside the tile (e.g. "Ön tərəf"). */
  title?: string;
  /** The private path to send with the form. */
  onFile: (path: string) => void;
  /** A document is already on file (an edit). */
  hasFile?: boolean;
  onError: (message: string) => void;
};

/** An ID card or licence photo, with its label above. */
export function DocumentPicker({ label, ...tile }: { label: string } & Omit<TileProps, "title">) {
  return (
    <div>
      <div className="mb-2 text-sm font-medium">{label}</div>
      <div className="max-w-[220px]">
        <DocumentTile {...tile} />
      </div>
    </div>
  );
}

/**
 * One document photo as a card-shaped tile: tapping it opens the camera on a
 * phone (the file picker on a computer), the link under it the gallery. It
 * uploads to private storage (only the Fermachi team can open it), so the
 * preview is the local file, and a document already on file shows as added.
 */
export function DocumentTile({ title, onFile, hasFile, onError }: TileProps) {
  const t = useT();
  const o = t.ownerSetup;
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pick(file: File) {
    setBusy(true);
    const small = await shrinkImage(file);
    const fd = new FormData();
    fd.append("file", small);
    const r = await uploadDocumentAction(fd);
    setBusy(false);
    if (!r.ok || !r.path) return onError(r.ok ? "" : r.message);
    setPreview(URL.createObjectURL(small));
    onFile(r.path);
  }

  function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) void pick(f);
    e.target.value = "";
  }

  const added = preview != null || hasFile;
  return (
    <div className="flex flex-col items-center gap-1">
      {/* Phones open the camera straight away (capture); computers ignore it. */}
      <input ref={camera} type="file" accept="image/*" capture="environment" className="hidden" onChange={onChange} />
      <input ref={gallery} type="file" accept="image/*" className="hidden" onChange={onChange} />
      <button
        type="button"
        disabled={busy}
        onClick={() => camera.current?.click()}
        className={`relative flex aspect-[1.58] w-full flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border-2 transition-colors ${
          added ? "border-[var(--primary)] bg-[var(--primary-soft)]" : "border-dashed border-[var(--border)] hover:border-[var(--primary)]"
        }`}
      >
        {preview ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)]">
              <Icon name="check" size={14} />
            </span>
          </>
        ) : (
          <>
            <Icon name={added ? "checkCircle" : "camera"} size={26} className={added ? "text-[var(--primary)]" : "text-[var(--muted)]"} />
            {title && <span className="text-sm font-semibold">{title}</span>}
            <span className="text-xs text-[var(--muted)]">{added ? o.changePhoto : o.takePhoto}</span>
          </>
        )}
        {busy && <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-sm font-semibold text-white">…</span>}
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => gallery.current?.click()}
        className="flex min-h-11 items-center gap-1 whitespace-nowrap px-1 text-[13px] font-medium text-[var(--primary)]"
      >
        <Icon name="image" size={15} />
        {o.fromGallery}
      </button>
    </div>
  );
}

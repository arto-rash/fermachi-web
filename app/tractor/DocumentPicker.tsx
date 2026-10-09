"use client";

import { useRef, useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import { shrinkImage } from "@/lib/image-resize";
import { uploadDocumentAction } from "./actions";

/**
 * Pick an ID card or licence photo. It uploads to private storage (only the
 * Fermachi team can open it), so the preview is the local file, and a
 * document already on file just shows as added.
 */
export function DocumentPicker({
  label,
  onFile,
  hasFile,
  onError,
}: {
  label: string;
  /** The private path to send with the form. */
  onFile: (path: string) => void;
  /** A document is already on file (an edit). */
  hasFile?: boolean;
  onError: (message: string) => void;
}) {
  const t = useT();
  const o = t.ownerSetup;
  const ref = useRef<HTMLInputElement>(null);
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

  const added = preview != null || hasFile;
  return (
    <div>
      <div className="mb-2 text-sm font-medium">{label}</div>
      <div className="flex items-center gap-3">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="" className="h-16 w-24 rounded-lg object-cover" />
        ) : (
          <span
            className={`flex h-16 w-24 items-center justify-center rounded-lg border border-dashed ${
              added ? "border-[var(--primary)] text-[var(--primary)]" : "border-[var(--border)] text-[var(--muted)]"
            }`}
          >
            <Icon name={added ? "checkCircle" : "camera"} size={22} />
          </span>
        )}
        <input
          ref={ref}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void pick(f);
            e.target.value = "";
          }}
        />
        <button type="button" className="btn btn-outline btn-sm" disabled={busy} onClick={() => ref.current?.click()}>
          {busy ? "…" : added ? o.changePhoto : o.addPhoto}
        </button>
      </div>
    </div>
  );
}

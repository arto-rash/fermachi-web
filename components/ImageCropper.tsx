"use client";

/**
 * Frame an image inside a fixed shape before it is uploaded.
 *
 * The banner slot has a locked ratio and used to centre-crop whatever arrived,
 * so a 16:9 upload silently lost half its height and the admin had no say in
 * which half. Here they drag and zoom, and the region they frame is the file
 * that gets stored, so the slot never has to crop again and the preview is the
 * real thing.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Point = { x: number; y: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export function ImageCropper({
  file,
  aspect,
  outputWidth,
  outputHeight,
  labels,
  onCancel,
  onCropped,
}: {
  file: File;
  aspect: number;
  outputWidth: number;
  outputHeight: number;
  labels: { title: string; hint: string; zoom: string; cancel: string; confirm: string };
  onCancel: () => void;
  onCropped: (cropped: File) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragFrom = useRef<{ pointer: Point; offset: Point } | null>(null);

  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [frameW, setFrameW] = useState(0);
  const [zoom, setZoom] = useState(1);
  /**
   * The point of the image held at the centre of the frame, in normalized
   * image coordinates. Storing the focal point rather than a pixel offset
   * means the first frame is centred before anything has been measured, and
   * zooming pulls towards what the admin is looking at instead of the corner.
   */
  const [focal, setFocal] = useState<Point>({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);

  // Derived from the file rather than held in state, so there is no render
  // where the two disagree. Revoked when the file changes or we unmount.
  const src = useMemo(() => URL.createObjectURL(file), [file]);
  useEffect(() => () => URL.revokeObjectURL(src), [src]);

  // The frame is fluid, so measure it rather than assuming a width.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => setFrameW(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [src]);

  const frameH = frameW / aspect;
  // Scale at which the image exactly covers the frame; zoom multiplies it.
  const base = natural && frameW ? Math.max(frameW / natural.w, frameH / natural.h) : 1;
  const scale = base * zoom;
  const drawnW = natural ? natural.w * scale : 0;
  const drawnH = natural ? natural.h * scale : 0;

  /** Keep the image covering the frame: no empty gutters, ever. */
  const clamp = useCallback(
    (p: Point): Point => ({
      x: Math.min(0, Math.max(frameW - drawnW, p.x)),
      y: Math.min(0, Math.max(frameH - drawnH, p.y)),
    }),
    [frameW, frameH, drawnW, drawnH],
  );

  // Derived on read rather than corrected back into state, so zooming out
  // cannot leave a frame rendered with the offset it had a moment ago.
  const shown = clamp({
    x: frameW / 2 - focal.x * drawnW,
    y: frameH / 2 - focal.y * drawnH,
  });

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture(e.pointerId);
    dragFrom.current = { pointer: { x: e.clientX, y: e.clientY }, offset: focal };
  }

  function onPointerMove(e: React.PointerEvent) {
    const from = dragFrom.current;
    if (!from || !drawnW || !drawnH) return;
    // Dragging right moves the image right, which means looking further left.
    setFocal({
      x: clamp01(from.offset.x - (e.clientX - from.pointer.x) / drawnW),
      y: clamp01(from.offset.y - (e.clientY - from.pointer.y) / drawnH),
    });
  }

  function onPointerUp() {
    dragFrom.current = null;
  }

  async function confirm() {
    const img = imgRef.current;
    if (!img || !natural || !frameW) return;
    setBusy(true);
    try {
      // Map the framed region back onto the original pixels.
      const sx = -shown.x / scale;
      const sy = -shown.y / scale;
      const sw = frameW / scale;
      const sh = frameH / scale;

      const canvas = document.createElement("canvas");
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, outputWidth, outputHeight);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outputWidth, outputHeight);

      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.85));
      if (!blob) return;
      const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
      onCropped(new File([blob], name, { type: "image/jpeg", lastModified: Date.now() }));
    } finally {
      setBusy(false);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-xl">
        <div className="mb-1 text-base font-semibold">{labels.title}</div>
        <p className="mb-3 text-[11px] text-[var(--muted)]">{labels.hint}</p>

        <div
          ref={frameRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className="relative w-full cursor-grab touch-none overflow-hidden rounded-xl border border-[var(--border)] bg-[#eef1ea] active:cursor-grabbing"
          style={{ aspectRatio: String(aspect) }}
        >
          {src && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              ref={imgRef}
              src={src}
              alt=""
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setNatural({ w: el.naturalWidth, h: el.naturalHeight });
              }}
              className="absolute max-w-none select-none"
              style={{
                width: drawnW || undefined,
                height: drawnH || undefined,
                left: shown.x,
                top: shown.y,
              }}
            />
          )}
        </div>

        <label className="mt-3 block">
          <span className="mb-1 block text-xs font-semibold">{labels.zoom}</span>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            {labels.cancel}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={confirm}
            disabled={busy || !natural}
          >
            {labels.confirm}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

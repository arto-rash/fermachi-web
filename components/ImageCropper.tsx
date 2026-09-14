"use client";

/**
 * Frame a picture before it is uploaded.
 *
 * The shape the admin picks here is the shape the banner becomes, because the
 * cropped file is what gets stored. "As it is" keeps the picture's own
 * proportions, so the common case is one click; the other presets are there
 * when a banner should be flatter or taller than the source happens to be.
 *
 * Pan by dragging or with the arrow keys, zoom with the slider, the wheel, or
 * a two-finger pinch. The framed region can never leave the picture, so there
 * are no empty gutters to explain away.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Point = { x: number; y: number };

export type AspectOption = { key: string; label: string; value: number };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
/** How far one arrow-key press slides the picture, as a share of its size. */
const NUDGE = 0.02;

export function ImageCropper({
  file,
  aspects,
  outputWidth,
  labels,
  onCancel,
  onCropped,
}: {
  file: File;
  /** Shapes on offer; the first is selected. */
  aspects: AspectOption[];
  outputWidth: number;
  labels: {
    title: string;
    hint: string;
    shape: string;
    zoom: string;
    reset: string;
    cancel: string;
    confirm: string;
  };
  onCancel: () => void;
  onCropped: (cropped: File, width: number, height: number) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dragFrom = useRef<{ pointer: Point; focal: Point } | null>(null);
  const pointers = useRef(new Map<number, Point>());
  const pinchFrom = useRef<{ distance: number; zoom: number } | null>(null);

  const [aspectKey, setAspectKey] = useState(aspects[0]?.key ?? "");
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [frameW, setFrameW] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [focal, setFocal] = useState<Point>({ x: 0.5, y: 0.5 });
  const [busy, setBusy] = useState(false);

  const aspect = aspects.find((a) => a.key === aspectKey)?.value ?? aspects[0]?.value ?? 2.6;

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
  }, []);

  const frameH = frameW / aspect;
  // Scale at which the picture exactly covers the frame; zoom multiplies it.
  const base = natural && frameW ? Math.max(frameW / natural.w, frameH / natural.h) : 1;
  const scale = base * zoom;
  const drawnW = natural ? natural.w * scale : 0;
  const drawnH = natural ? natural.h * scale : 0;

  /** Keep the picture covering the frame: no empty gutters, ever. */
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

  // Wheel zoom needs a non-passive listener to stop the page scrolling under it.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom((z) => clampZoom(z * (1 - e.deltaY * 0.0015)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Escape closes it, as any modal should.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  const outputHeight = Math.round(outputWidth / aspect);

  function reset() {
    setZoom(1);
    setFocal({ x: 0.5, y: 0.5 });
  }

  function onPointerDown(e: React.PointerEvent) {
    (e.target as Element).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchFrom.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom };
      dragFrom.current = null;
    } else {
      dragFrom.current = { pointer: { x: e.clientX, y: e.clientY }, focal };
    }
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two fingers: pinch to zoom, measured against where the gesture started.
    if (pointers.current.size === 2 && pinchFrom.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchFrom.current.distance > 0) {
        setZoom(clampZoom((pinchFrom.current.zoom * distance) / pinchFrom.current.distance));
      }
      return;
    }

    const from = dragFrom.current;
    if (!from || !drawnW || !drawnH) return;
    // Dragging right moves the picture right, which means looking further left.
    setFocal({
      x: clamp01(from.focal.x - (e.clientX - from.pointer.x) / drawnW),
      y: clamp01(from.focal.y - (e.clientY - from.pointer.y) / drawnH),
    });
  }

  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchFrom.current = null;
    if (pointers.current.size === 0) dragFrom.current = null;
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const step: Record<string, Point> = {
      ArrowLeft: { x: -NUDGE, y: 0 },
      ArrowRight: { x: NUDGE, y: 0 },
      ArrowUp: { x: 0, y: -NUDGE },
      ArrowDown: { x: 0, y: NUDGE },
    };
    const d = step[e.key];
    if (!d) return;
    e.preventDefault();
    setFocal((f) => ({ x: clamp01(f.x + d.x), y: clamp01(f.y + d.y) }));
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
      onCropped(
        new File([blob], name, { type: "image/jpeg", lastModified: Date.now() }),
        outputWidth,
        outputHeight,
      );
    } finally {
      setBusy(false);
    }
  }

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] grid place-items-center bg-black/60 p-4"
      onPointerDown={(e) => {
        // Only a click on the backdrop itself, not one that started inside.
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white p-4 shadow-xl">
        <div className="mb-1 text-base font-semibold">{labels.title}</div>
        <p className="mb-3 text-[11px] text-[var(--muted)]">{labels.hint}</p>

        {aspects.length > 1 && (
          <div className="mb-3">
            <span className="mb-1.5 block text-xs font-semibold">{labels.shape}</span>
            <div className="flex flex-wrap gap-2">
              {aspects.map((a) => (
                <button
                  key={a.key}
                  type="button"
                  onClick={() => setAspectKey(a.key)}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    a.key === aspectKey
                      ? "border-[var(--primary)] bg-[#eaf2e6] text-[var(--primary)]"
                      : "border-[var(--border)] hover:bg-[#f0f3ec]"
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          ref={frameRef}
          tabIndex={0}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="relative w-full cursor-grab touch-none overflow-hidden rounded-xl border border-[var(--border)] bg-[#eef1ea] outline-none ring-[var(--primary)] focus-visible:ring-2 active:cursor-grabbing"
          style={{ aspectRatio: String(aspect) }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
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
          {/* Thirds, to line a subject up against. Never intercepts a drag. */}
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <div className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <div className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <div className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
          </div>
        </div>

        <div className="mt-3 flex items-end gap-3">
          <label className="min-w-0 flex-1">
            <span className="mb-1 block text-xs font-semibold">{labels.zoom}</span>
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset} disabled={busy}>
            {labels.reset}
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] tabular-nums text-[var(--muted)]">
            {outputWidth} × {outputHeight}
          </span>
          <span className="flex gap-2">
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
          </span>
        </div>
      </div>
    </div>,
    document.body,
  );
}

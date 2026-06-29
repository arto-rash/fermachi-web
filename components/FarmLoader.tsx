"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { useNavActive } from "./NavActive";

/**
 * Web ports of the mobile "delight" animations (hand-drawn farm scenes), shown
 * centered while a (blocking, dynamic) navigation is in flight. A random one
 * plays each time; they cross / spin through the middle of the screen.
 *
 * The mobile originals are React Native + Reanimated and can't run here, so
 * these are faithful re-builds with plain <div>s + CSS keyframes (see globals.css
 * fl-* keyframes).
 */

const INK = "#2b2a26";
const PAPER = "#fbf7ec";
const GREEN = "#2f8f4f";
const GOLD = "#d8a23b";
const YELLOW = "#f4c430";
const WING = "rgba(206,234,245,0.95)";
const BWING = "#e8732b";
const BWING2 = "#f2b134";

const ink = (w: number) => `${w}px solid ${INK}`;
const abs: CSSProperties = { position: "absolute" };

/** Wrapper that crosses the screen horizontally through the vertical middle. */
function Cross({ w, h, dur, children }: { w: number; h: number; dur: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "fixed",
        left: "50%",
        top: "50%",
        width: w,
        height: h,
        marginLeft: -w / 2,
        marginTop: -h / 2,
        willChange: "transform",
        animation: `fl-cross ${dur}s linear infinite`,
      }}
    >
      <div style={{ position: "relative", width: w, height: h, animation: "fl-bob 1.1s ease-in-out infinite" }}>
        {children}
      </div>
    </div>
  );
}

/** Wrapper that stays centered (for spinners like the sun). */
function Center({ w, h, children, anim }: { w: number; h: number; children: React.ReactNode; anim?: string }) {
  return (
    <div
      style={{
        position: "fixed",
        left: "50%",
        top: "50%",
        width: w,
        height: h,
        marginLeft: -w / 2,
        marginTop: -h / 2,
        willChange: "transform",
        animation: anim,
      }}
    >
      {children}
    </div>
  );
}

// ---- Tractor: putters across, wheels spin ----------------------------------
function Tractor() {
  const wheel: CSSProperties = { animation: "fl-spin 0.6s linear infinite" };
  return (
    <Cross w={92} h={62} dur={3}>
      <div style={{ ...abs, left: -6, bottom: 2, width: 11, height: 11, borderRadius: 6, background: "rgba(120,120,110,0.22)" }} />
      <div style={{ ...abs, left: -17, bottom: 9, width: 8, height: 8, borderRadius: 4, background: "rgba(120,120,110,0.16)" }} />
      {/* body */}
      <div style={{ ...abs, left: 4, bottom: 16, width: 74, height: 19, background: GREEN, border: ink(2.5), borderRadius: 7 }} />
      {/* cabin + window */}
      <div style={{ ...abs, left: 8, bottom: 30, width: 30, height: 22, background: PAPER, border: ink(2.5), borderRadius: 6 }}>
        <div style={{ ...abs, right: 4, top: 4, width: 13, height: 9, background: "#bcd9c6", border: ink(1.5), borderRadius: 2 }} />
      </div>
      {/* exhaust */}
      <div style={{ ...abs, left: 60, bottom: 35, width: 5, height: 14, background: INK, borderRadius: 2 }} />
      {/* headlight */}
      <div style={{ ...abs, left: 74, bottom: 22, width: 7, height: 7, borderRadius: 4, background: GOLD, border: ink(1.5) }} />
      {/* rear wheel */}
      <div style={{ ...abs, left: 6, bottom: 0, width: 34, height: 34, borderRadius: 17, border: ink(4), background: PAPER, display: "grid", placeItems: "center", ...wheel }}>
        <div style={{ ...abs, width: 22, height: 2.5, background: INK }} />
        <div style={{ ...abs, width: 2.5, height: 22, background: INK }} />
        <div style={{ width: 8, height: 8, borderRadius: 4, background: GOLD, border: ink(1.5) }} />
      </div>
      {/* front wheel */}
      <div style={{ ...abs, left: 58, bottom: 0, width: 22, height: 22, borderRadius: 11, border: ink(3.5), background: PAPER, display: "grid", placeItems: "center", ...wheel }}>
        <div style={{ ...abs, width: 13, height: 2, background: INK }} />
        <div style={{ ...abs, width: 2, height: 13, background: INK }} />
        <div style={{ width: 5, height: 5, borderRadius: 3, background: GOLD }} />
      </div>
    </Cross>
  );
}

// ---- Bee: flies across, wings flap, body waves -----------------------------
function Bee() {
  return (
    <Cross w={62} h={46} dur={3.4}>
      <div style={{ ...abs, left: 14, top: 1, width: 22, height: 13, borderRadius: 8, background: WING, border: ink(1.5), transformOrigin: "right center", animation: "fl-flap-l 0.18s ease-in-out infinite" }} />
      <div style={{ ...abs, left: 26, top: 1, width: 22, height: 13, borderRadius: 8, background: WING, border: ink(1.5), transformOrigin: "left center", animation: "fl-flap-r 0.18s ease-in-out infinite" }} />
      <div style={{ ...abs, left: 3, top: 21, width: 9, height: 6, background: INK, borderTopRightRadius: 3, borderBottomRightRadius: 3 }} />
      <div style={{ ...abs, left: 9, top: 13, width: 36, height: 24, borderRadius: 12, background: YELLOW, border: ink(2), overflow: "hidden" }}>
        <div style={{ ...abs, left: 9, top: 0, width: 6, height: 24, background: INK }} />
        <div style={{ ...abs, left: 21, top: 0, width: 6, height: 24, background: INK }} />
      </div>
      <div style={{ ...abs, left: 41, top: 15, width: 16, height: 16, borderRadius: 8, background: "#23221f", border: ink(2) }} />
      <div style={{ ...abs, left: 52, top: 7, width: 2, height: 9, background: INK, transform: "rotate(28deg)" }} />
    </Cross>
  );
}

// ---- Butterfly: flies across, wings flap (scaleX) --------------------------
function Butterfly() {
  return (
    <Cross w={56} h={48} dur={3.8}>
      <div style={{ position: "relative", width: 56, height: 48, display: "grid", placeItems: "center" }}>
        <div style={{ ...abs, left: 0, top: 5, display: "flex", flexDirection: "column", alignItems: "flex-end", transformOrigin: "right center", animation: "fl-bfly 0.24s ease-in-out infinite" }}>
          <div style={{ width: 24, height: 18, background: BWING, border: ink(2), borderTopLeftRadius: 14, borderBottomLeftRadius: 10, borderTopRightRadius: 4, borderBottomRightRadius: 4, marginBottom: 2 }} />
          <div style={{ width: 18, height: 14, background: BWING2, border: ink(2), borderBottomLeftRadius: 12, borderTopLeftRadius: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 }} />
        </div>
        <div style={{ ...abs, right: 0, top: 5, display: "flex", flexDirection: "column", alignItems: "flex-start", transformOrigin: "left center", animation: "fl-bfly 0.24s ease-in-out infinite" }}>
          <div style={{ width: 24, height: 18, background: BWING, border: ink(2), borderTopRightRadius: 14, borderBottomRightRadius: 10, borderTopLeftRadius: 4, borderBottomLeftRadius: 4, marginBottom: 2 }} />
          <div style={{ width: 18, height: 14, background: BWING2, border: ink(2), borderBottomRightRadius: 12, borderTopRightRadius: 4, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 }} />
        </div>
        <div style={{ width: 6, height: 30, borderRadius: 3, background: "#23221f", border: ink(1.5) }} />
        <div style={{ ...abs, top: 1, left: 25, width: 1.5, height: 9, background: INK, transform: "rotate(-22deg)" }} />
        <div style={{ ...abs, top: 1, left: 30, width: 1.5, height: 9, background: INK, transform: "rotate(22deg)" }} />
      </div>
    </Cross>
  );
}

// ---- Sun: rays turn, gentle pulse (stays centered) -------------------------
function Sun() {
  return (
    <Center w={128} h={128} anim="fl-pulse 1.3s ease-in-out infinite">
      <div style={{ ...abs, inset: 0, display: "grid", placeItems: "center", animation: "fl-spin 9s linear infinite" }}>
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} style={{ ...abs, width: 128, height: 128, display: "flex", justifyContent: "center", transform: `rotate(${i * 30}deg)` }}>
            <div style={{ width: 9, height: 22, background: GOLD, border: ink(1.5), borderRadius: 3, marginTop: 1 }} />
          </div>
        ))}
      </div>
      <div style={{ ...abs, left: "50%", top: "50%", width: 66, height: 66, marginLeft: -33, marginTop: -33, borderRadius: 33, background: YELLOW, border: ink(3) }} />
    </Center>
  );
}

const LOADERS = [Tractor, Bee, Butterfly, Sun];

/**
 * Full-screen, click-through loading overlay. Shows a random farm animation
 * centered while a sidebar navigation is in flight (NavActive.target set),
 * then fades out the moment it commits.
 */
export function FarmLoadingOverlay() {
  const { target } = useNavActive();
  // Only show on genuinely slow navigations, so fast/cached ones don't flash.
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!target) {
      setShow(false);
      return;
    }
    const t = setTimeout(() => setShow(true), 220);
    return () => clearTimeout(t);
  }, [target]);
  // New random pick each time a navigation starts.
  const idx = useMemo(() => Math.floor(Math.random() * LOADERS.length), [target]);
  if (!target || !show) return null;
  const Anim = LOADERS[idx];
  return (
    <div
      data-fl
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 60,
        pointerEvents: "none",
        background: "rgba(244,247,241,0.5)",
        backdropFilter: "blur(2px)",
        WebkitBackdropFilter: "blur(2px)",
        animation: "fl-fade-in 160ms ease both",
      }}
    >
      <Anim />
    </div>
  );
}

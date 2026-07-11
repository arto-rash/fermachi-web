import { ImageResponse } from "next/og";

// Open Graph / Twitter share image (1200x630) for the dashboard host.
// The colourful six-plot field mark (logo-mark.svg) on clean white.
export const alt = "Fermachi – kənd təsərrüfatı platforması";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The six-plot mark in the brand's 48-unit grid, in full brand colours.
const TILES: { x: number; y: number; c: string }[] = [
  { x: 5.5, y: 5.5, c: "#1f5d3b" },
  { x: 18.5, y: 5.5, c: "#3e8f63" },
  { x: 31.5, y: 5.5, c: "#f0c552" },
  { x: 5.5, y: 18.5, c: "#143a25" },
  { x: 18.5, y: 18.5, c: "#1f5d3b" },
  { x: 5.5, y: 31.5, c: "#3e8f63" },
];
const U = 5.4; // 48 grid units -> ~259px mark

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* The colourful field mark. */}
        <div style={{ position: "relative", width: 48 * U, height: 48 * U, display: "flex" }}>
          {TILES.map((t, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: t.x * U,
                top: t.y * U,
                width: 11 * U,
                height: 11 * U,
                borderRadius: 3 * U,
                background: t.c,
              }}
            />
          ))}
        </div>

        <div style={{ marginTop: 44, fontSize: 112, fontWeight: 700, letterSpacing: -4, color: "#0e1410", display: "flex" }}>
          Fermachi
        </div>
        <div style={{ marginTop: 8, fontSize: 42, fontWeight: 600, color: "#3e8f63", display: "flex" }}>
          Kənd təsərrüfatı platforması
        </div>
      </div>
    ),
    { ...size },
  );
}

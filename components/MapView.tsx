import React from "react";

interface Marker {
  x: number; // 0-100
  y: number; // 0-100
  label?: string;
  tone?: "primary" | "accent" | "danger" | "info";
  pulse?: boolean;
}

const TONES = {
  primary: "#1f6b3a",
  accent: "#d8a23b",
  danger: "#c0392b",
  info: "#2c6fb0",
};

export function MapView({
  markers = [],
  height = 280,
  route,
  caption,
}: {
  markers?: Marker[];
  height?: number;
  route?: { points: { x: number; y: number }[] };
  caption?: string;
}) {
  return (
    <div
      className="relative w-full overflow-hidden rounded-xl border"
      style={{ height, background: "linear-gradient(160deg,#eaf0e3 0%,#dde7d2 100%)" }}
    >
      {/* faux roads / fields */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id="hatch" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(28)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="#cdd9bf" strokeWidth="1.3" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="100" height="100" fill="url(#hatch)" opacity="0.4" />
        {/* fields */}
        <rect x="10" y="22" width="32" height="22" fill="#c9d9b3" opacity="0.6" rx="1.2" />
        <rect x="55" y="14" width="28" height="18" fill="#bdcfa3" opacity="0.55" rx="1.2" />
        <rect x="48" y="55" width="36" height="26" fill="#c4d2ad" opacity="0.55" rx="1.2" />
        <rect x="8" y="64" width="28" height="22" fill="#bdcfa3" opacity="0.5" rx="1.2" />
        {/* roads */}
        <path d="M0,50 L100,52" stroke="#f6f7f3" strokeWidth="2.5" opacity="0.85" />
        <path d="M40,0 L42,100" stroke="#f6f7f3" strokeWidth="2" opacity="0.75" />
        <path d="M0,80 Q40,72 100,86" stroke="#f6f7f3" strokeWidth="1.5" opacity="0.6" fill="none" />
        {route && route.points.length >= 2 && (
          <polyline
            points={route.points.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            stroke={TONES.info}
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
        )}
      </svg>

      {markers.map((m, i) => (
        <div
          key={i}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${m.x}%`, top: `${m.y}%` }}
        >
          <div className="relative flex flex-col items-center">
            {m.pulse && (
              <span
                className="absolute rounded-full"
                style={{
                  width: 28,
                  height: 28,
                  background: TONES[m.tone ?? "primary"],
                  opacity: 0.25,
                  animation: "ping 1.6s cubic-bezier(0,0,0.2,1) infinite",
                  top: -4,
                  left: -4,
                }}
              />
            )}
            <span
              className="rounded-full border-2 border-white shadow"
              style={{
                width: 20,
                height: 20,
                background: TONES[m.tone ?? "primary"],
              }}
            />
            {m.label && (
              <span className="mt-1 px-1.5 py-0.5 text-[10px] bg-white/95 rounded shadow border whitespace-nowrap">
                {m.label}
              </span>
            )}
          </div>
        </div>
      ))}

      {caption && (
        <div className="absolute bottom-2 left-2 right-2 bg-white/85 backdrop-blur rounded-md px-2 py-1 text-[11px] text-[var(--muted)]">
          {caption}
        </div>
      )}

      <style>{`
        @keyframes ping {
          0% { transform: scale(0.6); opacity: 0.6; }
          80%, 100% { transform: scale(1.6); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

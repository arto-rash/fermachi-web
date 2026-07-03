// The Fermachi mark: six rounded plots stepping down like a field. Inlined SVG
// (crisp, styleable, no network fetch). Mirrors public/brand/logo-mark.svg.
// Pass `reversed` on dark surfaces so the dark-green tiles don't vanish.
const POS: [number, number][] = [
  [5.5, 5.5], [18.5, 5.5], [31.5, 5.5],
  [5.5, 18.5], [18.5, 18.5],
  [5.5, 31.5],
];
const COLORS = ["#1f5d3b", "#3e8f63", "#f0c552", "#143a25", "#1f5d3b", "#3e8f63"];

export function BrandMark({
  size = 32,
  reversed = false,
  className,
}: {
  size?: number;
  reversed?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label="Fermachi"
    >
      {POS.map(([x, y], i) => (
        <rect key={i} x={x} y={y} width={11} height={11} rx={3} fill={reversed ? "#f6f1e4" : COLORS[i]} />
      ))}
    </svg>
  );
}

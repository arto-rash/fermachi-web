/**
 * A quick confetti burst for happy moments (approving a listing, etc.).
 * Pure DOM + Web Animations API, no dependency. Client-only.
 */
export function celebrate(originX?: number, originY?: number) {
  if (typeof document === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;

  const colors = ["#1f6b3a", "#5fb83d", "#f0a92e", "#2f9ed6", "#199e7e"];
  const x = originX ?? window.innerWidth / 2;
  const y = originY ?? window.innerHeight / 3;
  const count = 90;

  for (let i = 0; i < count; i++) {
    const piece = document.createElement("div");
    const size = 6 + Math.random() * 8;
    piece.style.cssText =
      `position:fixed;left:${x}px;top:${y}px;width:${size}px;height:${size * 0.6}px;` +
      `background:${colors[i % colors.length]};z-index:9999;border-radius:2px;` +
      `pointer-events:none;will-change:transform,opacity;`;
    document.body.appendChild(piece);

    const angle = Math.random() * Math.PI * 2;
    const velocity = 120 + Math.random() * 240;
    const dx = Math.cos(angle) * velocity;
    const dy = Math.sin(angle) * velocity - 140; // bias upward, then gravity pulls down
    const rot = (Math.random() - 0.5) * 800;

    piece
      .animate(
        [
          { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy + 320}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: 900 + Math.random() * 600, easing: "cubic-bezier(0.2, 0.6, 0.3, 1)", fill: "forwards" },
      )
      .finished.then(() => piece.remove())
      .catch(() => piece.remove());
  }
}

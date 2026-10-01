// The FermachiAI mascot: a small geometric robot that gently bobs and blinks.
// Ported 1:1 from the mobile home AI banner (fermachi-mobile MiniBot) — cream
// shell, dark eyes, a gold chest bar. Pure CSS animation (see .fbot-* in
// globals.css), so it works in server components and respects reduced motion.
// The cream shell reads on gold/green/dark surfaces; keep it off white.
const SHELL = "#fffdf6";
const DARK = "#33240a";
const ACCENT = "var(--accent)";

export function MiniBot({ scale = 1, className }: { scale?: number; className?: string }) {
  const s = (n: number) => `${n * scale}px`;
  const eye = { width: s(8), height: s(13), borderRadius: s(4), background: DARK };

  return (
    <div
      className={className}
      style={{ width: s(46), height: s(69), position: "relative" }}
      aria-hidden
    >
      <div className="fbot-body flex flex-col items-center">
        {/* antenna */}
        <div style={{ width: s(7), height: s(7), borderRadius: s(4), background: DARK, marginBottom: s(1) }} />
        <div style={{ width: s(3), height: s(7), borderRadius: s(2), background: DARK, marginBottom: s(1) }} />
        {/* head */}
        <div
          className="flex items-center justify-center"
          style={{ width: s(46), height: s(34), borderRadius: s(11), background: SHELL, gap: s(9) }}
        >
          <span className="fbot-eye" style={eye} />
          <span className="fbot-eye" style={eye} />
        </div>
        {/* body */}
        <div
          className="flex items-center justify-center"
          style={{
            width: s(34),
            height: s(16),
            background: SHELL,
            marginTop: s(2),
            borderTopLeftRadius: s(4),
            borderTopRightRadius: s(4),
            borderBottomLeftRadius: s(9),
            borderBottomRightRadius: s(9),
          }}
        >
          <span style={{ width: s(14), height: s(4), borderRadius: s(2), background: ACCENT }} />
        </div>
      </div>
    </div>
  );
}

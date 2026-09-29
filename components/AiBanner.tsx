import Link from "next/link";
import { MiniBot } from "@/components/MiniBot";
import { Chevron } from "@/components/ui";
import { getT } from "@/lib/locale";

/**
 * The FermachiAI invitation, in the product's own voice: the gold panel with
 * the bobbing mascot that members already know from their home screen. Reused
 * verbatim for guests so the AI feels like part of the product they're
 * browsing, not an ad — only the destination differs (sign-in, for guests).
 */
export async function AiBanner({ href, blurb }: { href: string; blurb?: string }) {
  const t = await getT();
  return (
    <Link href={href} className="block press">
      <div
        className="h-full rounded-3xl p-5 sm:p-6 flex items-center gap-4 glow-gold"
        style={{ background: "var(--grad-gold)" }}
      >
        <MiniBot scale={0.72} className="shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block text-lg font-extrabold text-[#33240a]">{t.ai.navLabel}</span>
          <span className="block text-sm text-[#52400f]">{blurb ?? t.home.aiSubtitle}</span>
        </span>
        <Chevron dir="right" size={18} />
      </div>
    </Link>
  );
}

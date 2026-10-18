import Link from "next/link";
import { MiniBot } from "@/components/MiniBot";
import { Icon } from "@/components/ui";
import { getT } from "@/lib/locale";

/**
 * The gold FermachiAI card, as in the app: text on the left, the bobbing
 * mascot on the right. The text is the on-wheat ink, the same in both
 * appearances. Guests get it too; only the destination differs (sign-in).
 */
export async function AiBanner({ href, blurb }: { href: string; blurb?: string }) {
  const t = await getT();
  return (
    <Link href={href} className="@container block h-full transition-transform duration-150 active:scale-[0.97]">
      <span className="flex h-full items-center gap-3 rounded-[20px] bg-[var(--accent)] p-4 shadow-[var(--shadow-card)]">
        <span className="min-w-0 flex-1">
          <span className="display block truncate text-lg text-[var(--on-accent)]">{t.ai.title}</span>
          <span className="mt-0.5 line-clamp-2 text-[13px] text-[var(--on-accent)] opacity-80">{blurb ?? t.home.aiSubtitle}</span>
        </span>
        <MiniBot className="shrink-0" />
        {/* In a narrow card (laptop 2×2) the title needs the chevron's room. */}
        <Icon name="chevronForward" size={20} className="shrink-0 text-[var(--on-accent)] opacity-80 @max-[260px]:hidden" />
      </span>
    </Link>
  );
}

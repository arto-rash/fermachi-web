import Link from "next/link";
import { Icon } from "@/components/ui";
import type { MissedWork } from "@/lib/services";

/**
 * Jobs are in a tractor's reach, but no tractor of mine does their work: say
 * which works, and send me to add them (/equipment).
 */
export function MissedWorks({ works, text, action }: { works: MissedWork[]; text: (works: string) => string; action: string }) {
  if (works.length === 0) return null;
  return (
    <Link href="/equipment" className="card press flex items-center gap-3 p-4">
      <span className="tile h-11 w-11 shrink-0">
        <Icon name="tractor" size={22} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold">{text(works.map((w) => w.name).join(", "))}</span>
        <span className="block text-[13px] font-bold text-[var(--primary)]">{action}</span>
      </span>
      <Icon name="chevronForward" size={18} className="text-[var(--muted)]" />
    </Link>
  );
}

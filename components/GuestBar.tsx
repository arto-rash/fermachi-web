import Link from "next/link";
import { getT } from "@/lib/locale";
import { loginHref, registerHref, type GuestReason } from "@/lib/guest";

/**
 * The one-line invitation a signed-out visitor sees above browsable content.
 * It states the deal plainly — look freely, sign in to act — so a bounced
 * action later is never a surprise. `next` carries them back here afterwards.
 */
export async function GuestBar({ next, reason }: { next?: string; reason?: GuestReason }) {
  const t = await getT();
  return (
    <div className="hidden lg:flex mb-4 rounded-2xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 flex-wrap items-center gap-x-4 gap-y-2">
      <div className="min-w-0 flex-1">
        <div className="text-sm font-semibold">{t.guest.barTitle}</div>
        <p className="text-xs text-[var(--muted)]">{t.guest.barBlurb}</p>
      </div>
      <div className="flex gap-2 shrink-0">
        <Link href={loginHref(next, reason)} className="btn btn-outline btn-sm">
          {t.login.signIn}
        </Link>
        <Link href={registerHref(next, reason)} className="btn btn-primary btn-sm">
          {t.login.register}
        </Link>
      </div>
    </div>
  );
}

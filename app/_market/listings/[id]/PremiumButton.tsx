"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { useLocale, useT } from "@/components/LocaleProvider";
import { makePremiumAction } from "../actions";

const INTL_TAG: Record<string, string> = { az: "az-AZ", en: "en-GB", ru: "ru-RU" };

/** The "Make premium" call-to-action on a listing's detail page. Shows the
 *  remaining window while active, and extends it on a repeat purchase. */
export function PremiumButton({
  listingId,
  isPremium,
  premiumUntil,
}: {
  listingId: number;
  isPremium: boolean;
  premiumUntil: string | null;
}) {
  const t = useT();
  const { locale } = useLocale();
  const router = useRouter();
  const [pending, start] = useTransition();

  function onClick() {
    if (!confirm(t.premium.confirm)) return;
    start(async () => {
      const r = await makePremiumAction(listingId);
      if (!r.ok) alert(r.message);
      else router.refresh();
    });
  }

  const until =
    isPremium && premiumUntil
      ? new Intl.DateTimeFormat(INTL_TAG[locale] ?? "en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }).format(new Date(premiumUntil))
      : null;

  return (
    <div
      className="rounded-xl border px-4 py-3 flex items-center gap-3 flex-wrap"
      style={{ borderColor: "color-mix(in srgb, var(--accent) 45%, transparent)", background: "var(--amber-soft)" }}
    >
      <span className="text-[var(--accent)] text-xl leading-none">★</span>
      <div className="flex-1 min-w-0">
        <div className="font-semibold">{isPremium ? t.premium.active : t.premium.make}</div>
        <div className="text-sm text-[var(--muted)]">{until ?? t.premium.subtitle}</div>
      </div>
      <span className="text-sm font-semibold text-[var(--accent)]">{t.premium.priceMonthly}</span>
      <button className="btn btn-primary btn-sm" disabled={pending} onClick={onClick}>
        {pending ? t.common.loading : isPremium ? t.premium.extend : t.premium.make}
      </button>
    </div>
  );
}

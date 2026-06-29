"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, StatusBadge, Avatar, Chevron } from "@/components/ui";
import { ListingCard } from "@/components/ListingCard";
import { useLocale, useT } from "@/components/LocaleProvider";
import { fmtDateTime, fmtMoney } from "@/lib/format";
import { tService } from "@/lib/i18n";
import type { Booking, Category, Listing } from "@/lib/api-types";

type Context = "buy" | "sell";

/** Web twin of the mobile home screen: one Buy / Sell toggle, the same cards,
 *  the same wording – instead of a stats-wall dashboard. */
export function HomeTabs({
  meId,
  bookings,
  listings,
  categories,
}: {
  meId: number;
  bookings: Booking[];
  listings: Listing[];
  categories: Category[];
}) {
  const t = useT();
  const [context, setContext] = useState<Context>("buy");

  return (
    <div className="space-y-4">
      {/* Buy / Sell toggle – mirrors mobile's segmented control */}
      <div className="flex rounded-full bg-[#eef1ea] p-1">
        {(
          [
            { value: "buy", label: t.home.findAndBook },
            { value: "sell", label: t.home.sellAndRentOut },
          ] as { value: Context; label: string }[]
        ).map((it) => (
          <button
            key={it.value}
            type="button"
            onClick={() => setContext(it.value)}
            className={`flex-1 rounded-full py-2 text-sm font-semibold transition-colors ${
              context === it.value
                ? "bg-white text-[var(--primary)] shadow-sm"
                : "text-[var(--muted)]"
            }`}
          >
            {it.label}
          </button>
        ))}
      </div>

      {context === "buy" ? (
        <BuyHome listings={listings} categories={categories} />
      ) : (
        <SellHome meId={meId} bookings={bookings} />
      )}
    </div>
  );
}

function HowItWorks({ steps }: { steps: string[] }) {
  const t = useT();
  return (
    <Card className="p-4">
      <div className="text-sm font-bold mb-3">{t.home.howItWorks}</div>
      {/* Stacked on phones, one horizontal strip on desktop */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-full bg-[#e3f3e7] text-[var(--primary)] text-xs font-bold flex items-center justify-center shrink-0">
              {i + 1}
            </span>
            <span className="text-sm text-[var(--muted)]">{s}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function BuyHome({ listings, categories }: { listings: Listing[]; categories: Category[] }) {
  const t = useT();
  const router = useRouter();

  return (
    <>
      {/* The two CTAs share a row on desktop instead of stacking phone-style */}
      <div className="grid lg:grid-cols-2 gap-4">
        <Link href="/marketplace" className="block">
          <Card className="p-4 h-full flex items-center gap-3 !bg-[var(--primary)] !border-[var(--primary)] text-white hover:opacity-95 transition-opacity">
            <span className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-2xl leading-none">
              +
            </span>
            <span className="flex-1">
              <span className="block font-bold">{t.home.placeAnOrder}</span>
              <span className="block text-sm text-white/85">
                {t.home.equipmentServicesSupplies}
              </span>
            </span>
            <span aria-hidden>›</span>
          </Card>
        </Link>

        <Link href="/ai" className="block">
          <Card className="p-4 h-full flex items-center gap-3 hover:bg-[#f6f8f3] transition-colors">
            <span className="w-10 h-10 rounded-full bg-[#e3f3e7] flex items-center justify-center text-[var(--primary)]">
              ✦
            </span>
            <span className="flex-1">
              <span className="block font-bold">{t.ai.navLabel}</span>
              <span className="block text-sm text-[var(--muted)]">{t.home.aiSubtitle}</span>
            </span>
            <span className="text-[var(--muted)]" aria-hidden>
              ›
            </span>
          </Card>
        </Link>
      </div>

      <HowItWorks
        steps={[t.home.buyStep1, t.home.buyStep2, t.home.buyStep3, t.home.buyStep4]}
      />

      <div>
        <div className="text-sm font-bold mb-2">{t.home.browseByCategory}</div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((c) => (
            <Link
              key={c.id}
              href="/marketplace"
              className="shrink-0 rounded-full border border-[var(--border)] bg-white px-4 py-1.5 text-sm font-medium hover:bg-[#f0f3ec] transition-colors"
            >
              {tService(t, c.slug, c.name)}
            </Link>
          ))}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm font-bold">{t.home.availableNow}</div>
          <Link href="/marketplace" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] font-medium">
            {t.common.seeAll} <Chevron dir="right" size={13} />
          </Link>
        </div>
        {listings.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="font-semibold">{t.home.nothingAvailable}</div>
            <div className="text-sm text-[var(--muted)] mt-1">
              {t.home.tryDifferentCategory}
            </div>
          </Card>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {listings.slice(0, 8).map((l) => (
              <ListingCard
                key={l.id}
                listing={l}
                href={`/marketplace/${l.id}`}
                onSelect={(id) => router.push(`/farmer/book?listing_id=${id}`)}
              />
            ))}
          </div>
        )}
      </div>
    </>
  );
}

function SellHome({ meId, bookings }: { meId: number; bookings: Booking[] }) {
  const t = useT();
  const { locale } = useLocale();

  const selling = bookings.filter((b) => b.provider?.id === meId);
  const pending = selling.filter((b) => b.status === "pending");
  const active = selling.filter((b) =>
    ["accepted", "scheduled", "in_progress"].includes(b.status),
  );
  const earned = selling
    .filter((b) => b.status === "completed")
    .reduce((s, b) => s + (b.final_price ?? 0), 0);
  const currency = selling.find((b) => b.currency)?.currency;

  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3">
          <div className="text-lg font-extrabold">{pending.length}</div>
          <div className="text-xs text-[var(--muted)]">{t.home.pending}</div>
        </Card>
        <Card className="p-3">
          <div className="text-lg font-extrabold">{active.length}</div>
          <div className="text-xs text-[var(--muted)]">{t.home.active}</div>
        </Card>
        <Card className="p-3">
          <div className="text-lg font-extrabold truncate">
            {fmtMoney(earned, currency, locale)}
          </div>
          <div className="text-xs text-[var(--muted)]">{t.home.earned}</div>
        </Card>
      </div>

      <Link href="/owner/requests" className="block">
        <Card className="p-4 flex items-center gap-3 !bg-[var(--primary)] !border-[var(--primary)] text-white hover:opacity-95 transition-opacity">
          <span className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
            📣
          </span>
          <span className="flex-1">
            <span className="block font-bold">{t.home.nearbyRequests}</span>
            <span className="block text-sm text-white/85">{t.home.nearbyRequestsHint}</span>
          </span>
          <span aria-hidden>›</span>
        </Card>
      </Link>

      <HowItWorks
        steps={[t.home.sellStep1, t.home.sellStep2, t.home.sellStep3, t.home.sellStep4]}
      />

      {/* Side by side on desktop; stacked phone-style below lg */}
      <div className="grid lg:grid-cols-2 gap-4 items-start">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-bold">{t.home.needsYourAction}</div>
            <Link href="/owner/fleet" className="inline-flex items-center gap-1 text-sm text-[var(--primary)] font-medium">
              {t.nav.myListings} <Chevron dir="right" size={13} />
            </Link>
          </div>
          {pending.length === 0 ? (
            <Card className="p-5 text-sm text-[var(--muted)]">{t.home.noPendingRequests}</Card>
          ) : (
            <div className="space-y-2">
              {pending.map((b) => (
                <SellRow key={b.id} booking={b} />
              ))}
            </div>
          )}
        </div>

        {active.length > 0 && (
          <div>
            <div className="text-sm font-bold mb-2">{t.home.inProgress}</div>
            <div className="space-y-2">
              {active.map((b) => (
                <SellRow key={b.id} booking={b} />
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

function SellRow({ booking: b }: { booking: Booking }) {
  const t = useT();
  const { locale } = useLocale();
  return (
    <Link href={`/farmer/bookings/${b.id}`} className="block">
      <Card className="p-4 flex items-center gap-3 hover:bg-[#f6f8f3] transition-colors">
        <Avatar name={b.customer.name} color="#1f6b3a" size={36} />
        <div className="flex-1 min-w-0">
          <div className="font-medium truncate">
            {b.customer.name} · {b.listing?.title ?? tService(t, b.category?.slug, b.category?.name)}
          </div>
          <div className="text-xs text-[var(--muted)]">
            {b.farm?.name ?? "–"}
            {b.estimated_hectares ? ` · ${b.estimated_hectares} ${t.common.hectares}` : ""}
            {" · "}
            {fmtDateTime(b.scheduled_for, locale)}
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="font-semibold text-sm">
            {fmtMoney(b.agreed_price ?? b.quoted_price ?? 0, b.currency, locale)}
          </div>
          <div className="mt-0.5">
            <StatusBadge status={b.status} />
          </div>
        </div>
      </Card>
    </Link>
  );
}

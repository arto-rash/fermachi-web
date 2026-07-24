import Link from "next/link";
import { BannerCarousel } from "@/components/BannerCarousel";
import { CountUp } from "@/components/CountUp";
import { Card, Chevron, Icon } from "@/components/ui";
import { MiniBot } from "@/components/MiniBot";
import { listBanners, listBookings, pickArray } from "@/lib/services";
import { requireUser } from "@/lib/session";
import { getT } from "@/lib/locale";

export const dynamic = "force-dynamic";

const ACTIVE_STATUSES = new Set(["pending", "accepted", "in_progress", "scheduled"]);

// Home ("Əsas") – mirrors the redesigned mobile home: one dashboard for
// everyone (no buy/sell toggle), a bold greeting hero with the active-orders
// count, the gold FermachiAI banner, four big service cards and a services
// list that matches the mobile "+" sheet.
export default async function MemberDashboard() {
  const [user, t] = await Promise.all([requireUser(), getT()]);
  const [bookingsRes, banners] = await Promise.all([
    listBookings(),
    // A banner outage must never break the dashboard.
    listBanners().catch(() => []),
  ]);
  const bookings = pickArray(bookingsRes);
  const activeCount = bookings.filter((b) => ACTIVE_STATUSES.has(b.status)).length;

  const services = [
    { icon: "tractor", label: t.home.rentMachinery, href: "/marketplace?type=rental", tint: "#e3f3e7", color: "#2e7d43" },
    { icon: "leaf", label: t.home.fieldServices, href: "/marketplace?type=service", tint: "#dfeaf8", color: "#2f5fa0" },
    { icon: "basket", label: t.home.buySupplies, href: "/marketplace?type=goods", tint: "#fbedd2", color: "#9a6b1a" },
  ] as const;

  const quickRows = [
    { icon: "cart", label: t.home.placeAnOrder, href: "/farmer/book" },
    { icon: "megaphone", label: t.request.tabRequest, href: "/farmer/book?request=1" },
    { icon: "tag", label: t.nav.myListings, href: "/farmer/listings" },
    { icon: "map", label: t.nav.myFarms, href: "/farmer/farms" },
    { icon: "wrench", label: t.nav.myEquipment, href: "/farmer/equipment" },
    { icon: "chat", label: t.nav.support, href: "/support" },
  ] as const;

  return (
    <div className="space-y-5">
      {/* Greeting hero with the one number that matters. */}
      <section className="hero-panel rounded-3xl p-6 sm:p-8">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center gap-6">
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t.farmer.dashboard.welcome}, {user.name.split(" ")[0]}!
            </h1>
            <p className="mt-1 text-sm text-white/80">{t.farmer.dashboard.blurb}</p>
          </div>
          <Link
            href="/farmer/bookings"
            className="press glass-strong rounded-2xl px-5 py-4 flex items-center gap-4 text-[var(--foreground)]"
          >
            <span className="text-3xl font-extrabold text-[var(--primary)] tabular-nums">
              <CountUp value={activeCount} />
            </span>
            <span className="leading-tight">
              <span className="block font-bold text-sm">{t.home.activeOrders}</span>
              <span className="block text-xs text-[var(--muted)]">
                {activeCount > 0 ? t.home.ordersHint : t.home.noActiveOrders}
              </span>
            </span>
            <Chevron dir="right" size={16} />
          </Link>
        </div>
      </section>

      {/* FermachiAI banner – the guide, front and center like mobile. */}
      <Link href="/ai?new=1" className="block press">
        <div
          className="rounded-3xl p-5 sm:p-6 flex items-center gap-4 glow-gold"
          style={{ background: "var(--grad-gold)" }}
        >
          <MiniBot scale={0.72} className="shrink-0" />
          <span className="flex-1">
            <span className="block text-lg font-extrabold text-[#33240a]">{t.ai.navLabel}</span>
            <span className="block text-sm text-[#52400f]">{t.home.aiSubtitle}</span>
          </span>
          <Chevron dir="right" size={18} />
        </div>
      </Link>

      {/* The four things a member comes here to do. */}
      <div>
        <div className="text-sm font-bold mb-2">{t.home.services}</div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger">
          {services.map((s) => (
            <Link key={s.href} href={s.href} className="block press">
              <Card className="p-5 h-full card-hover">
                <span
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{ backgroundColor: s.tint, color: s.color }}
                >
                  <Icon name={s.icon} size={24} />
                </span>
                <div className="mt-3 font-bold">{s.label}</div>
              </Card>
            </Link>
          ))}
          <Link href="/farmer/listings" className="block press">
            <Card className="p-5 h-full !bg-[var(--primary)] !border-[var(--primary)] text-white card-hover">
              <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center">
                <Icon name="coins" size={24} />
              </span>
              <div className="mt-3 font-bold">{t.home.sellAndEarn}</div>
            </Card>
          </Link>
        </div>
      </div>

      {/* Nearby requests – the provider work feed, one slim row. */}
      <Link href="/farmer/requests" className="block press">
        <Card className="p-4 flex items-center gap-3 card-hover">
          <span className="w-10 h-10 rounded-xl bg-[#dfeaf8] flex items-center justify-center text-[#2f5fa0]">
            <Icon name="megaphone" size={20} />
          </span>
          <span className="flex-1">
            <span className="block font-bold text-sm">{t.home.nearbyRequests}</span>
            <span className="block text-xs text-[var(--muted)]">{t.home.nearbyRequestsHint}</span>
          </span>
          <Chevron dir="right" size={16} />
        </Card>
      </Link>

      {/* Everything else, one tap away – the web twin of the mobile "+" sheet. */}
      <div>
        <Card className="divide-y divide-[var(--border)]">
          <div className="grid sm:grid-cols-2">
            {quickRows.map((r) => (
              <Link
                key={r.href}
                href={r.href}
                className="flex items-center gap-3 px-4 py-3.5 hover:bg-[#f6f8f3] transition-colors"
              >
                <span className="w-9 h-9 rounded-xl bg-[#e3f3e7] flex items-center justify-center text-[#2e7d43]">
                  <Icon name={r.icon} size={18} />
                </span>
                <span className="flex-1 font-medium text-sm">{r.label}</span>
                <Chevron dir="right" size={14} />
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <BannerCarousel banners={banners} />
    </div>
  );
}

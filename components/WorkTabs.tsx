import Link from "next/link";
import { Icon, SegmentedPills, pillClass, type IconName } from "@/components/ui";
import { getT } from "@/lib/locale";
import type { User } from "@/lib/api-types";

/**
 * The top of İşlərim (/bookings and /listings), as in the app: two segments,
 * orders and the member's own listings, and for tractor owners and drivers a
 * row of shortcuts to their tractor work.
 */
export async function WorkTabs({ user, active }: { user: User; active: "orders" | "listings" }) {
  const t = await getT();
  const isAdmin = user.roles.includes("admin");
  const owner = !!user.is_tractor_owner && !isAdmin;
  const operator = !!user.is_operator && !isAdmin;
  const shortcuts: { href: string; label: string; icon: IconName }[] = [
    ...(owner ? [{ href: "/tractor/jobs", label: t.nav.tractorJobs, icon: "navigate" as const }] : []),
    ...(operator ? [{ href: "/tractor/invites", label: t.nav.tractorInvites, icon: "send" as const }] : []),
    ...(owner ? [{ href: "/tractor/planning", label: t.nav.tractorPlanning, icon: "chart" as const }] : []),
  ];
  return (
    <div className="mb-4 space-y-3">
      <SegmentedPills
        className="lg:max-w-md"
        value={active}
        options={[
          { value: "orders", label: t.nav.workOrders, icon: "receipt", href: "/bookings" },
          { value: "listings", label: t.nav.workListings, icon: "tags", href: "/listings" },
        ]}
      />
      {shortcuts.length > 0 && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 no-scrollbar min-[600px]:mx-0 min-[600px]:px-0">
          {shortcuts.map((s) => (
            <Link key={s.href} href={s.href} className={pillClass(false)}>
              <Icon name={s.icon} size={16} />
              {s.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

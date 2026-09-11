import { Card, CardHeader } from "@/components/ui";
import { getT } from "@/lib/locale";
import { tComponent, tRating } from "@/lib/i18n";

/** Keys that are shown as machine data rather than as free-form specs. */
const MACHINE_KEYS = ["make", "model", "year", "hours", "serial_number"] as const;

const RATING_TONE: Record<string, string> = {
  works: "badge-green",
  repair: "badge-amber",
  broken: "badge-red",
  unknown: "badge-gray",
};

/**
 * What a buyer who cannot come and look is actually buying: the machine's
 * identity, its hours, what has been done to it, and how each key component
 * rated at inspection. The brief calls this the buyer's assurance, so it gets
 * its own panel rather than being lost among the specs.
 */
export async function ConditionReport({ attributes }: { attributes: Record<string, unknown> }) {
  const t = await getT();
  const condition = (attributes.condition ?? {}) as Record<string, string>;
  const maintenance = typeof attributes.maintenance_history === "string" ? attributes.maintenance_history : null;
  const machine = MACHINE_KEYS.filter((k) => attributes[k] !== undefined && attributes[k] !== null && attributes[k] !== "");
  const components = Object.entries(condition);

  if (machine.length === 0 && components.length === 0 && !maintenance) return null;

  const label: Record<string, string> = {
    make: t.auction.make,
    model: t.auction.model,
    year: t.auction.year,
    hours: t.auction.hours,
    serial_number: t.auction.serialNumber,
  };

  return (
    <Card>
      <CardHeader title={t.auction.machine} subtitle={components.length > 0 ? t.auction.conditionHint : undefined} />
      <div className="p-5 space-y-5">
        {machine.length > 0 && (
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {machine.map((k) => (
              <div key={k}>
                <dt className="text-xs uppercase tracking-wide text-[var(--muted)]">{label[k]}</dt>
                <dd className="text-sm font-semibold mt-0.5">
                  {k === "hours" ? `${attributes[k]} ${t.auction.hours.toLowerCase()}` : String(attributes[k])}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {components.length > 0 && (
          <div>
            <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-2">{t.auction.condition}</div>
            <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
              {components.map(([key, rating]) => (
                <li key={key} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-sm">{tComponent(t, key)}</span>
                  <span className={`badge ${RATING_TONE[rating] ?? "badge-gray"}`}>{tRating(t, rating)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {maintenance && (
          <div>
            <div className="text-xs uppercase tracking-wide text-[var(--muted)] mb-1">{t.auction.maintenance}</div>
            <p className="text-sm whitespace-pre-wrap">{maintenance}</p>
          </div>
        )}
      </div>
    </Card>
  );
}

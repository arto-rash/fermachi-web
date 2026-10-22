"use client";

import { useState } from "react";
import { useT } from "@/components/LocaleProvider";
import { FarmMap } from "@/components/FarmMap";
import { FarmsMap } from "@/components/FarmsMap";
import { SectorIcon } from "@/components/SectorIcon";
import { Card, Icon } from "@/components/ui";
import { tSector } from "@/lib/i18n";
import type { Farm } from "@/lib/api-types";
import { FarmDialog } from "./FarmDialog";

/**
 * My farms. Phone: the app's farm cards, each with its outline. Laptop: every
 * farm on one big map with the list beside it; picking a card flies the map
 * to that farm, and clicking a pin picks its card.
 */
export function FarmsBrowser({ farms }: { farms: Farm[] }) {
  const t = useT();
  const [selected, setSelected] = useState<number | null>(null);
  const totalHa = farms.reduce((sum, f) => sum + (Number(f.size_hectares) || 0), 0);

  return (
    <>
      <div className="grid gap-3 min-[600px]:grid-cols-2 lg:hidden">
        {farms.map((f) => (
          <FarmCard key={f.id} farm={f} withMap />
        ))}
      </div>

      <div className="hidden gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <FarmsMap
          farms={farms}
          selectedId={selected}
          onSelect={setSelected}
          className="sticky top-4 h-[calc(100vh-136px)] min-h-[420px]"
        />
        <div className="space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="min-w-0 flex-1 text-[13px] font-semibold text-[var(--muted)]">
              {t.farmer.farms.countSummary(farms.length, String(Math.round(totalHa * 10) / 10))}
            </div>
            <FarmDialog />
          </div>
          {farms.map((f) => (
            <FarmCard key={f.id} farm={f} selected={selected === f.id} onSelect={() => setSelected(f.id)} />
          ))}
        </div>
      </div>
    </>
  );
}

/** The app's FarmCard: name with the hectares pill and edit, where it is, the crop, sector chips. */
function FarmCard({
  farm: f,
  withMap = false,
  selected = false,
  onSelect,
}: {
  farm: Farm;
  withMap?: boolean;
  selected?: boolean;
  onSelect?: () => void;
}) {
  const t = useT();
  const where = [f.address, f.region_label ?? f.region].filter(Boolean).join(", ");
  return (
    <Card
      className={`p-4 transition-shadow ${onSelect ? "cursor-pointer hover:shadow-[var(--shadow-raised)]" : ""} ${
        selected ? "ring-2 ring-[var(--primary)]" : ""
      }`}
    >
      <div
        onClick={onSelect}
        onKeyDown={(e) => onSelect && (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onSelect())}
        role={onSelect ? "button" : undefined}
        tabIndex={onSelect ? 0 : undefined}
        aria-pressed={onSelect ? selected : undefined}
        className="outline-none"
      >
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1 truncate text-base font-bold">{f.name}</div>
          {f.size_hectares != null && (
            <span className="rounded-lg bg-[var(--primary-soft)] px-2 py-[3px] text-xs font-bold text-[var(--primary)]">
              {f.size_hectares} ha
            </span>
          )}
          {/* Editing is its own action, not a pick of the card. */}
          <span className="-my-2 -mr-2" onClick={(e) => e.stopPropagation()}>
            <FarmDialog farm={f} trigger="icon" />
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-1 truncate text-[13px] text-[var(--muted)]">
          <Icon name="pin" size={12} />
          {where || t.bookFlow.locationSet}
        </div>
        {f.primary_crop && (
          <div className="mt-1.5 flex items-center gap-1 truncate text-[13px] text-[var(--muted)]">
            <Icon name="leaf" size={12} className="text-[var(--primary)]" />
            {/* Capitalised, as in the app ("Buğda"). */}
            {f.primary_crop.charAt(0).toLocaleUpperCase("az") + f.primary_crop.slice(1)}
          </div>
        )}
        {f.sectors && f.sectors.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {f.sectors.map((s) => (
              <span
                key={s.id}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--primary-soft)] px-2 py-[3px] text-xs font-semibold text-[var(--primary)]"
              >
                <SectorIcon name={s.icon} size={12} />
                {tSector(t, s.slug, s.name)}
              </span>
            ))}
          </div>
        )}
      </div>
      {withMap && f.boundary && (
        <div className="mt-2.5">
          <FarmMap
            readOnly
            height={160}
            initialBoundary={f.boundary}
            // The API sends coordinates as decimal strings.
            center={{ lat: Number(f.latitude), lng: Number(f.longitude) }}
          />
        </div>
      )}
    </Card>
  );
}

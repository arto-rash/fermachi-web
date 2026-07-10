import {
  mdiBee,
  mdiCarrot,
  mdiCheese,
  mdiCow,
  mdiEgg,
  mdiFish,
  mdiFlowerTulip,
  mdiFoodApple,
  mdiFruitGrapes,
  mdiGrain,
  mdiGreenhouse,
  mdiPigVariant,
  mdiPineTree,
} from "@mdi/js";

// Illustrated sector icons — the same Material Community glyphs the mobile app
// renders, keyed by the `icon` name the backend seeds on each sector.
const PATHS: Record<string, string> = {
  grain: mdiGrain,
  carrot: mdiCarrot,
  "food-apple": mdiFoodApple,
  "fruit-grapes": mdiFruitGrapes,
  greenhouse: mdiGreenhouse,
  "flower-tulip": mdiFlowerTulip,
  cow: mdiCow,
  cheese: mdiCheese,
  egg: mdiEgg,
  "pig-variant": mdiPigVariant,
  fish: mdiFish,
  bee: mdiBee,
  "pine-tree": mdiPineTree,
};

export function SectorIcon({
  name,
  size = 28,
  className,
}: {
  name: string | null;
  size?: number;
  className?: string;
}) {
  const d = (name && PATHS[name]) || mdiGrain;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" aria-hidden>
      <path d={d} />
    </svg>
  );
}

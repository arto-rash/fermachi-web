import { FARMER_ART, FARMER_TINTS, SCENE_ART, type Scene } from "./placeholder-art.g";

export type { Scene };

/** Root category slug -> the scene that shows what the listing is. */
const SCENE_BY_ROOT: Record<string, Scene> = {
  "plant-protection": "protection",
  fertilizer: "fertilizer",
  seed: "seed",
  feed: "feed",
  produce: "produce",
  tractor: "machinery",
  harvester: "machinery",
  "machinery-sale": "machinery",
  "sprayer-rig": "machinery",
  irrigation: "machinery",
  drone: "machinery",
  transport: "machinery",
  plowing: "fieldwork",
  planting: "fieldwork",
  spraying: "fieldwork",
  harrowing: "fieldwork",
  harvesting: "fieldwork",
  baling: "fieldwork",
  agronomy: "fieldwork",
  "agro-services": "fieldwork",
  "labor-crew": "fieldwork",
  "soil-testing": "fieldwork",
  livestock: "livestock",
  veterinary: "livestock",
};

/**
 * The placeholder scene for a photoless listing: by its root category, else
 * by how it's transacted (rent a machine, hire a service, buy goods).
 */
export function sceneFor(type: string | null | undefined, path?: { slug: string }[] | null): Scene {
  const root = path?.[0]?.slug;
  if (root && SCENE_BY_ROOT[root]) return SCENE_BY_ROOT[root];
  if (type === "rental") return "machinery";
  if (type === "service") return "fieldwork";
  return "produce";
}

/** Markup with every {{n}} shade mixed from the tint's CSS colours. */
function paint(svg: string, tint: { bg: string; fg: string }): string {
  return svg.replace(
    /(fill|stroke)="\{\{(\d+)\}\}"/g,
    (_, attr, n) => `style="${attr}:color-mix(in srgb, ${tint.fg} ${n}%, ${tint.bg})"`,
  );
}

/** A scene's markup in the listing's tint. */
export function paintScene(scene: Scene, tint: { bg: string; fg: string }): string {
  return paint(SCENE_ART[scene], tint);
}

/** Stable so the same name always gets the same farmer shade. */
export function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return h;
}

/** The farmer's markup in the shade picked by the person's name. */
export function paintFarmer(name: string): string {
  const t = FARMER_TINTS[Math.abs(hashString(name)) % FARMER_TINTS.length];
  return paint(FARMER_ART, { bg: `var(--${t}-soft)`, fg: `var(--${t})` });
}

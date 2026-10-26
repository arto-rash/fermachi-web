import type { Segment, TractorService } from "@/lib/api-types";

/**
 * The bundled E · Tarla photos (public/photos, the same set as the app's
 * assets/photos and backend/public/seed). An admin-uploaded image always wins.
 */
export const PHOTOS = {
  field: "/photos/field-1.jpg",
  plough: "/photos/tractor-1.jpg",
  cab: "/photos/tractor-2.jpg",
  harvest: "/photos/harvester-1.jpg",
  aerial: "/photos/drone-1.jpg",
  hands: "/photos/service-1.jpg",
  farmer: "/photos/service-2.jpg",
  berries: "/photos/produce-1.jpg",
  drip: "/photos/irrigation-1.jpg",
  cattle: "/photos/livestock-1.jpg",
} as const;

const BY_GROUP: Record<string, string> = {
  plowing: PHOTOS.plough,
  harrowing: PHOTOS.field,
  planting: PHOTOS.hands,
  spraying: PHOTOS.aerial,
  "soil-cultivation": PHOTOS.field,
  harvesting: PHOTOS.harvest,
};

/** A tractor work's photo: the uploaded one, else its group's. */
export function servicePhoto(s: Pick<TractorService, "image_url" | "parent_slug"> | null | undefined): string {
  return s?.image_url || (s?.parent_slug ? BY_GROUP[s.parent_slug] : undefined) || PHOTOS.plough;
}

/** The round tile photo for a market shelf on Əsas. */
export function segmentPhoto(segment: Segment | "request"): string {
  return segment === "machinery" ? PHOTOS.plough : segment === "services" ? PHOTOS.hands : segment === "supplies" ? PHOTOS.berries : PHOTOS.farmer;
}

/** Each tractor work's group, for screens that only know the category slug. */
const WORK_GROUP: Record<string, string> = {
  "primary-ploughing": "plowing",
  "second-ploughing": "plowing",
  chisel: "plowing",
  ripper: "plowing",
  harrow: "harrowing",
  "rotary-harrow": "harrowing",
  "tandem-disc": "harrowing",
  "cotton-sowing": "planting",
  "cotton-resowing": "planting",
  "crop-spraying": "spraying",
  "fertilizer-spreading": "spraying",
  cultivation: "soil-cultivation",
  "rotary-cultivator": "soil-cultivation",
  ridging: "soil-cultivation",
  furrowing: "soil-cultivation",
  "residue-mulching": "soil-cultivation",
  "disc-ripper": "plowing",
  "heavy-disc-harrow": "harrowing",
  "crust-harrow": "harrowing",
  "fertilizer-sowing": "planting",
  "fertilizer-cultivation": "soil-cultivation",
  "water-pump": "soil-cultivation",
  "laser-levelling": "soil-cultivation",
  "cotton-picking": "harvesting",
  "cotton-repicking": "harvesting",
};

/** A job's photo from its category slug (the job carries no catalogue row). */
export function workPhoto(slug: string | null | undefined, uploaded?: string | null): string {
  return uploaded || BY_GROUP[WORK_GROUP[slug ?? ""] ?? slug ?? ""] || PHOTOS.plough;
}

import type { AdminActivity } from "@/lib/api-types";
import type { Dict } from "@/lib/i18n";

/**
 * One action log row as a sentence: what happened, and to which record. The
 * server stores the action code and a snapshot of the record's name; the
 * wording is ours, per locale.
 */
export function activityText(a: AdminActivity, t: Dict): string {
  const what = t.admin.activity.action[a.action] ?? a.action;
  const label = a.subject.label;
  return label ? `${what}: ${label}` : what;
}

/** Where the record lives in the panel, when it still has a page. */
export function activityHref(a: AdminActivity): string | null {
  const id = a.subject.id;
  switch (a.subject.type) {
    case "listing":
      return id ? `/admin/listings/${id}` : null;
    case "user":
      return id ? `/admin/users/${id}` : null;
    case "support_thread":
      return id ? `/admin/support/${id}` : null;
    case "conversation":
      return id ? `/admin/conversations/${id}` : null;
    case "auction":
      // HƏRRAC (disabled): restore `id ? `/auctions/${id}` : null`.
      return null;
    case "auction_event":
      // HƏRRAC (disabled): restore `id ? `/admin/auctions/sales/${id}` : "/admin/auctions/sales"`.
      return null;
    case "banner":
      return "/admin/banners";
    case "legal":
      return "/admin/legal";
    case "settings":
      return a.action === "settings.tractor_updated" ? "/admin/tractor-prices" : "/admin/settings";
    case "tractor_service":
      return "/admin/tractor-prices";
    case "booking":
      return id ? `/admin/bookings/${id}` : null;
    case "payment": {
      const bookingId = (a.meta as Record<string, unknown>)?.booking_id;
      return bookingId ? `/admin/bookings/${bookingId}` : "/admin/payments";
    }
    case "equipment": {
      const ownerId = (a.meta as Record<string, unknown>)?.owner_id;
      return ownerId ? `/admin/users/${ownerId}` : null;
    }
    default:
      return null;
  }
}

/** The details worth a second line: the reason given, what changed. */
export function activityDetail(a: AdminActivity, t: Dict): string | null {
  const h = t.admin.history;
  const m = a.meta as Record<string, unknown>;
  const parts: string[] = [];
  if (typeof m.reason === "string") parts.push(`${h.reason}: ${m.reason}`);
  if (typeof m.note === "string") parts.push(`${h.note}: ${m.note}`);
  if (typeof m.photos_removed === "number") {
    parts.push(h.photosRemoved(m.photos_removed) + (typeof m.photos_reason === "string" ? ` (${m.photos_reason})` : ""));
  }
  // An admin moving a tractor job: "Hazır → Tamamlandı".
  if (a.action === "booking.status_changed" && typeof m.to === "string") {
    const stage = (s: unknown) => (typeof s === "string" ? (t.adminEdit.statusOption[s] ?? t.tractorJob.stage[s] ?? s) : "–");
    parts.unshift(h.runs(stage(m.from), stage(m.to)));
  }
  if (a.action === "listing.auction_runs_set") {
    const show = (v: unknown) => (v == null ? h.houseLimit : String(v));
    parts.push(h.runs(show(m.from), show(m.to)));
  }
  // Price edits: "field: from → to".
  if (m.changes && typeof m.changes === "object") {
    for (const [k, v] of Object.entries(m.changes as Record<string, { from: unknown; to: unknown }>)) {
      parts.push(`${h.field[k] ?? k}: ${v.from ?? "–"} → ${v.to ?? "–"}`);
    }
  }
  if (Array.isArray(m.fields) && m.fields.length > 0) {
    // Crop corners and sizes are one change to a person: "the photo".
    const names = new Set(
      m.fields.map((f) => String(f).replace(/^(crop_[xywh]|image_(width|height)|photos_original)$/, "image_url")).map((f) => h.field[f] ?? f),
    );
    parts.push(`${h.fields}: ${[...names].join(", ")}`);
  }
  return parts.length ? parts.join(" · ") : null;
}

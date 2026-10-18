import type { Metadata } from "next";
import Link from "next/link";
import { notFound /* HƏRRAC (disabled): , redirect */ } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { ContactReveal } from "./ContactReveal";
import { Avatar, Card, Icon, SectionHeader, Stars, StatusBadge, Tag } from "@/components/ui";
import { ListingCard } from "@/components/ListingCard";
import { ListingGallery } from "@/components/ListingGallery";
import { sceneFor } from "@/components/placeholder-art";
import { BottomActionBar } from "@/components/BottomActionBar";
import { ApiError } from "@/lib/api";
import { GuestBar } from "@/components/GuestBar";
import { getListing, searchListings } from "@/lib/services";
import { abs } from "@/lib/site";
import type { Listing } from "@/lib/api-types";
import { getCurrentUser } from "@/lib/session";
import { loginHref } from "@/lib/guest";
import { getLocale, getT } from "@/lib/locale";
import { fmtMoney } from "@/lib/format";
import { tAttribute, tBillingUnit, tListingType, tService } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/**
 * Every listing used to inherit the site-wide title, so Google saw thousands of
 * pages calling themselves "Fermachi – Traktor marketplace" and treated them as
 * duplicates of one another. A lot carries its own name and a canonical of its
 * own; an imported partner row points its canonical at the partner, because the
 * listing is theirs and our page is a stub linking out to it.
 */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  let listing: Listing;
  try {
    listing = await getListing(Number(id));
  } catch {
    return { title: "–", robots: { index: false, follow: false } };
  }

  // HƏRRAC (disabled): the API 404s lots now, so this never runs.
  // // A lot lives at /auctions/{id}; this URL only redirects there.
  // if (listing.sale_mode === "auction" && listing.auction) {
  //   return { alternates: { canonical: `/auctions/${listing.auction.id}` } };
  // }

  const where = [listing.category?.name, listing.provider?.name].filter(Boolean).join(" · ");
  const description = listing.description?.trim()
    ? listing.description.trim().slice(0, 180)
    : [listing.title, where].filter(Boolean).join(" · ");

  return {
    title: listing.title,
    description,
    alternates: {
      canonical: listing.is_external && listing.external_url
        ? listing.external_url
        : `/marketplace/${listing.id}`,
    },
    openGraph: {
      type: "website",
      title: listing.title,
      description,
      url: abs(`/marketplace/${listing.id}`),
      images: listing.photo_url ? [{ url: listing.photo_url }] : undefined,
    },
  };
}

/** Public listing detail – where a Discover card click lands. Browsing only;
 *  the "Order" CTA carries the listing into the booking flow preselected. */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Public page: anyone can read a listing; ordering it needs an account.
  const user = await getCurrentUser();
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const { id } = await params;

  let listing;
  try {
    listing = await getListing(Number(id));
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 403)) notFound();
    throw e;
  }

  // HƏRRAC (disabled): the API 404s lots now, so this never runs.
  // // A lot is bid on, not ordered: its home is the auction page.
  // if (listing.sale_mode === "auction" && listing.auction) {
  //   redirect(`/auctions/${listing.auction.id}`);
  // }

  const isGuest = !user;
  const canOrder = !!user && !user.roles.includes("admin");
  const l = listing;
  const photos = l.photos?.length ? l.photos : l.photo_url ? [l.photo_url] : [];
  const attrs = Object.entries(l.attributes ?? {}).filter(([, v]) => v != null && String(v) !== "");
  // Imported listings carry what the price buys ("0.25 litr"); ours the billing unit.
  const suffix = l.is_external ? (l.unit ? `/${l.unit}` : "") : l.price_unit ? `/${tBillingUnit(t, l.price_unit)}` : "";
  const price = l.price != null ? `${fmtMoney(l.price, l.currency, locale)}${suffix}` : t.listingView.priceOnRequest;
  const category = l.category_path?.length
    ? l.category_path.map((n) => tService(t, n.slug, n.name)).join(" › ")
    : l.category
      ? tService(t, l.category.slug, l.category.name)
      : tListingType(t, l.type);
  const sellerName = l.provider?.name ?? l.external_store_name ?? null;

  // A few more from the same category (the leaf, else its root), so a sparse
  // listing doesn't end the page. Best-effort: the page stands without them.
  const similar = await findSimilar(l);

  // The title block: green category path, title, the big price, stars.
  const head = (
    <div>
      <div className="line-clamp-2 text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--primary)]">
        {category.toLocaleUpperCase(locale)}
      </div>
      <div className="mt-1.5 flex items-start gap-2">
        <h2 className="display min-w-0 flex-1 text-[26px]">{l.title}</h2>
        {l.is_premium && (
          <span className="mt-1 inline-flex shrink-0 items-center gap-[3px] rounded-full bg-[var(--accent)] px-2 py-[3px] text-xs font-extrabold text-[var(--on-accent)]">
            <Icon name="star" filled size={11} />
            {t.premium.badge}
          </span>
        )}
        {l.status !== "available" && (
          <span className="mt-1 shrink-0">
            <StatusBadge status={l.status} />
          </span>
        )}
      </div>
      <div className="display mt-1.5 text-[28px]">{price}</div>
      {/* A rating only once someone left one: "0.0" reads as bad. */}
      {l.rating_count > 0 && (
        <div className="mt-1.5">
          <Stars value={l.rating_avg} count={l.rating_count} />
        </div>
      )}
    </div>
  );

  // The one action: order / request, contact for imported rows, sign-in for guests.
  const action = l.is_external ? (
    // Fetched on the click, never rendered with the page, so crawlers don't
    // collect the partner's contacts.
    <ContactReveal listingId={l.id} />
  ) : l.status !== "available" ? null : canOrder ? (
    <Link href={`/book?listing_id=${l.id}`} className="btn btn-primary w-full justify-center">
      <Icon name={l.type === "goods" ? "cart" : "calendar"} filled size={18} />
      {l.type === "goods" ? t.listingView.orderThis : t.listingView.requestThis}
    </Link>
  ) : isGuest ? (
    <div>
      <Link href={loginHref(`/marketplace/${l.id}`, "order")} className="btn btn-primary w-full justify-center">
        <Icon name={l.type === "goods" ? "cart" : "calendar"} filled size={18} />
        {l.type === "goods" ? t.listingView.orderThis : t.listingView.requestThis}
      </Link>
      <p className="mt-2 text-center text-xs text-[var(--muted)]">{t.guest.orderNeedsAccount}</p>
    </div>
  ) : (
    <p className="text-center text-[13px] text-[var(--muted)]">{t.discover.adminBrowseOnly}</p>
  );

  const seller = sellerName && (
    <div className="flex items-center gap-3">
      <Avatar name={sellerName} src={l.provider?.avatar_url} size={44} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-bold">{sellerName}</div>
        {l.provider?.region && <div className="truncate text-[13px] text-[var(--muted)]">{l.provider.region}</div>}
      </div>
      {l.provider && (l.provider.rating_count ?? 0) > 0 && (
        <Stars value={l.provider.rating_avg ?? 0} count={l.provider.rating_count ?? undefined} size={12} />
      )}
    </div>
  );

  // Every fact as a tile: small label, the value under it.
  const facts: [string, string][] = [
    ...(l.quantity_available != null
      ? [[t.listingView.available, `${l.quantity_available}${l.unit ? ` ${l.unit}` : ""}`] as [string, string]]
      : []),
    ...(l.location.city_name ? [[t.listingView.city, l.location.city_name] as [string, string]] : []),
    ...(l.location.service_radius_km != null
      ? [[t.listingView.serviceRadius, `${l.location.service_radius_km} km`] as [string, string]]
      : []),
    ...(l.distance_km != null ? [[t.listingView.distance, `${l.distance_km.toFixed(1)} km`] as [string, string]] : []),
    ...attrs.map(([k, v]) => [tAttribute(t, k), String(v)] as [string, string]),
  ];

  // The side card's tiles: the first real facts, topped up to four with what
  // every listing has (deal type, exact category, the seller's region), so a
  // listing with one or two facts still fills the card.
  const leaf = l.category_path?.length ? l.category_path[l.category_path.length - 1] : l.category;
  const region = l.provider?.region?.trim();
  const keyFacts: [string, string][] = [
    ...facts,
    [t.listingView.dealType, tListingType(t, l.type)] as [string, string],
    ...(leaf ? [[t.listingView.category, tService(t, leaf.slug, leaf.name)] as [string, string]] : []),
    ...(region && region !== l.location.city_name ? [[t.listingView.region, region] as [string, string]] : []),
  ].slice(0, 4);

  // A fact tile; in the side card (compact) a long value stays on one line.
  const factTile = (label: string, value: string, compact = false) => (
    <div key={label} className="min-w-0 rounded-[16px] border border-[var(--border)] bg-[var(--card)] px-3 py-2.5">
      <div className="truncate text-[11px] font-bold text-[var(--muted)]">{label}</div>
      <div className={`mt-0.5 text-[15px] font-extrabold leading-snug ${compact ? "truncate" : "break-words"}`} title={value}>
        {value}
      </div>
    </div>
  );

  return (
    <div>
      <PageHeader title={l.title} />

      {/* Phone: the app's screen, top to bottom, with the action in a fixed
          bar. Laptop: a product header (the picture beside the title, price,
          action and seller, the two the same height), then the facts and the rest at full width. A
          drawing gets a modest box; real photos get more room. */}
      <div
        className={`lg:grid lg:items-stretch lg:gap-6 ${
          photos.length ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : "lg:grid-cols-[400px_minmax(0,1fr)]"
        }`}
      >
        {/* On a laptop the card sets the row's height and the picture fills
            it (absolutely placed, so a tall photo can't stretch the row). */}
        <div className={`lg:relative ${photos.length ? "lg:min-h-[340px]" : "lg:min-h-[280px]"}`}>
          <ListingGallery
            photos={photos}
            type={l.type}
            scene={sceneFor(l.type, l.category_path)}
            alt={l.title}
            noPhotoLabel={t.card.noPhoto}
            cover={!l.is_external}
            className="photo-under-bar -mx-4 -mt-2 h-[380px] min-[600px]:-mx-6 min-[600px]:h-[420px] lg:absolute lg:inset-0 lg:mx-0 lg:mt-0 lg:h-full lg:rounded-[22px]"
          />
        </div>
        {/* As tall as the picture: the seller sits on the card's floor. */}
        <Card className="hidden gap-4 p-5 lg:flex lg:flex-col">
          {head}
          {action}
          {/* The first few facts at a glance; the full list is below. */}
          {keyFacts.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {/* An odd last tile takes the whole row, so the grid stays even. */}
              {keyFacts.map(([label, value], i) => (
                <div key={label} className={keyFacts.length % 2 === 1 && i === keyFacts.length - 1 ? "col-span-2" : ""}>
                  {factTile(label, value, true)}
                </div>
              ))}
            </div>
          )}
          {seller && <div className="mt-auto border-t border-[var(--border)] pt-4">{seller}</div>}
        </Card>
      </div>

      {/* Phone and tablet: the paper sheet over the photo's foot. */}
      <div className="relative -mx-4 -mt-7 rounded-t-[28px] bg-[var(--background)] px-[22px] pt-[22px] min-[600px]:-mx-6 min-[600px]:px-6 lg:hidden">
        <div className="flex flex-wrap items-center gap-2">
          <Tag tone="ok">{tListingType(t, l.type)}</Tag>
          {l.location.city_name && (
            <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--muted)]">
              <Icon name="pin" size={14} />
              {l.location.city_name}
            </span>
          )}
          {l.is_premium && (
            <Tag tone="accent">
              <Icon name="star" filled size={11} />
              {t.premium.badge}
            </Tag>
          )}
          {l.status !== "available" && <StatusBadge status={l.status} />}
        </div>
        <h2 className="display mt-2 text-[30px]">{l.title}</h2>
        <div className="mt-0.5 text-[15px] font-semibold text-[var(--muted)]">{category}</div>
        {l.rating_count > 0 && (
          <div className="mt-1.5">
            <Stars value={l.rating_avg} count={l.rating_count} />
          </div>
        )}
        {keyFacts.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">{keyFacts.slice(0, 3).map(([label, value]) => factTile(label, value, true))}</div>
        )}
        {seller && <div className="card mt-3 p-3">{seller}</div>}
      </div>

      <div className="mt-3 space-y-3 lg:mt-6">
        {/* Below the photo: over it, the floating bar would cover the invitation. */}
        {isGuest && <GuestBar next={`/marketplace/${l.id}`} reason="order" />}

        {/* The full list; on a phone only when there is more than the three tiles. */}
        {facts.length > 0 && (
          <Card className={`p-4 ${facts.length <= 3 ? "hidden lg:block" : ""}`}>
            <SectionHeader title={attrs.length ? t.listingView.specs : t.listingView.details} />
            <div className="grid grid-cols-2 gap-2 min-[600px]:grid-cols-3 lg:grid-cols-4">
              {facts.map(([label, value]) => factTile(label, value))}
            </div>
          </Card>
        )}

        {l.description && (
          <Card className="p-4">
            <SectionHeader title={t.listingView.about} />
            <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-[var(--muted)]">{l.description}</p>
          </Card>
        )}

        {l.video_url && (
          <video
            src={l.video_url}
            controls
            playsInline
            preload="metadata"
            className="max-h-[420px] w-full rounded-[20px] bg-black"
          />
        )}


        {similar.length > 0 && (
          <section className="pt-3">
            <SectionHeader title={t.listingView.similar} />
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {similar.map((s) => (
                <ListingCard key={s.id} listing={s} href={`/marketplace/${s.id}`} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* The price in reach with the one action. */}
      {action && (
        <BottomActionBar>
          <div className="flex items-center gap-3">
            <div className="min-w-0 shrink-0">
              {l.price != null ? (
                <>
                  <span className="display text-[28px]">{fmtMoney(l.price, l.currency, locale)}</span>
                  <span className="text-[13px] font-semibold text-[var(--muted)]"> {suffix}</span>
                </>
              ) : (
                <span className="text-sm font-bold text-[var(--muted)]">{t.listingView.priceOnRequest}</span>
              )}
            </div>
            <div className="min-w-0 flex-1">{action}</div>
          </div>
        </BottomActionBar>
      )}
    </div>
  );
}

/** Up to four other listings from the same leaf category, else its root. */
async function findSimilar(l: Listing): Promise<Listing[]> {
  const ids = [l.category?.id, l.category_path?.[0]?.id].filter((x): x is number => x != null);
  const seen = new Set([l.id]);
  const out: Listing[] = [];
  for (const category_id of [...new Set(ids)]) {
    try {
      const res = await searchListings({ category_id, per_page: 9 });
      for (const s of res.data) {
        if (!seen.has(s.id) && s.sale_mode !== "auction") {
          seen.add(s.id);
          out.push(s);
        }
      }
    } catch {
      // A failed lookup only drops the row.
    }
    if (out.length >= 4) break;
  }
  return out.slice(0, 4);
}

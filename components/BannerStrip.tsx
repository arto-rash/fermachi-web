import Link from "next/link";
import type { Banner } from "@/lib/api-types";

/**
 * Bazar's slim promo strip (E · Tarla): the first banner as a 104px rounded
 * band with a dark fade from the left for its title. Əsas keeps the carousel.
 */
export function BannerStrip({ banner: b }: { banner: Banner }) {
  const link = b.link_url?.trim() || null;
  const external = !!link && /^https?:\/\//i.test(link);
  const body = (
    <span className="relative block h-[104px] overflow-hidden rounded-[20px] bg-[var(--auth-green)] lg:h-[140px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={b.image_url} alt={b.title ?? ""} className="absolute inset-0 h-full w-full object-cover" />
      {b.show_title && (
        <>
          <span className="absolute inset-0 bg-[linear-gradient(90deg,rgba(20,24,14,0.82),rgba(20,24,14,0.1))]" aria-hidden />
          <span className="display absolute left-4 right-[35%] top-1/2 line-clamp-2 -translate-y-1/2 text-[22px] text-white">{b.title}</span>
        </>
      )}
    </span>
  );
  if (!link) return body;
  return external ? (
    <a href={link} target="_blank" rel="noopener noreferrer" className="block">
      {body}
    </a>
  ) : (
    <Link href={link} className="block">
      {body}
    </Link>
  );
}

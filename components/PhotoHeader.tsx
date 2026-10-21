import type { ReactNode } from "react";

/**
 * The E · Tarla photo header: a full-bleed photo with a dark fade at the top
 * (for the bar over it) and at the foot (for the white title), followed by a
 * PhotoSheet that overlaps it with rounded corners.
 * - Phone and tablet: bleeds to the screen edges and under the top bar.
 * - Laptop: a wide rounded banner at the top of the content column.
 * The olive behind the photo shows while it loads, or when there is none.
 */
export function PhotoHeader({
  src,
  alt,
  eyebrow,
  badge,
  corner,
  title,
  subtitle,
  children,
  height = 360,
  lgHeight = 320,
  focus = "50% 50%",
  fill = false,
}: {
  src?: string | null;
  alt: string;
  eyebrow?: ReactNode;
  /** A small chip in the photo's top-right corner (the weather on Əsas). */
  badge?: ReactNode;
  /** Top-right on the photo, below the floating bar (a status tag, an expiry chip). */
  corner?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** Actions under the title (accent and glass buttons). */
  children?: ReactNode;
  /** Height on phones and tablets, including the part the sheet covers. */
  height?: number;
  lgHeight?: number;
  /** CSS object-position: which part of the photo to keep (a face, a tractor). */
  focus?: string;
  /** Fill the parent instead (the first slide of HeroSlides, which owns the box). */
  fill?: boolean;
}) {
  return (
    <div
      className={
        fill
          ? "relative h-full w-full overflow-hidden bg-[var(--auth-green)] text-white"
          : "photo-header photo-under-bar relative -mx-4 -mt-2 overflow-hidden bg-[var(--auth-green)] text-white min-[600px]:-mx-6 lg:mx-0 lg:mt-0 lg:rounded-[22px]"
      }
      style={fill ? undefined : { ["--ph-h" as string]: `${height}px`, ["--ph-lg-h" as string]: `${lgHeight}px` }}
    >
      {src && (
        // Plain <img> on purpose – avoids next/image remote-host config.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: focus }} fetchPriority="high" />
      )}
      <div className="absolute inset-x-0 top-0 h-[140px] bg-[linear-gradient(180deg,rgba(20,24,14,0.55),rgba(20,24,14,0))] lg:hidden" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-[72%] bg-[linear-gradient(0deg,var(--photo-fade),rgba(20,24,14,0))]" aria-hidden />
      {corner && <div className="absolute right-[18px] top-[68px] z-[1] lg:top-5">{corner}</div>}
      {/* In the slideshow (fill), a laptop's slide dots sit top-right, so the chip goes under them. */}
      {badge && !corner && (
        <div className={`absolute right-[18px] top-[68px] z-[1] flex max-w-[60%] justify-end ${fill ? "lg:top-[46px] xl:top-5" : "lg:top-5"}`}>{badge}</div>
      )}
      <div className="relative flex h-full flex-col justify-end gap-2.5 px-[22px] pb-12 lg:px-8 lg:pb-8">
        {eyebrow && <div className="eyebrow text-[var(--accent)]">{eyebrow}</div>}
        <h2 className="display max-w-[560px] text-[34px] min-[400px]:text-[38px] lg:text-[44px]">{title}</h2>
        {subtitle && <p className="max-w-[560px] text-sm text-white/90">{subtitle}</p>}
        {children && <div className="mt-1.5 flex flex-wrap gap-2.5">{children}</div>}
      </div>
    </div>
  );
}

/**
 * The paper sheet under a PhotoHeader: on phones it rides up over the photo's
 * foot with 28px corners; on a laptop it is just the content below the banner.
 */
export function PhotoSheet({ children }: { children: ReactNode }) {
  return (
    <div className="relative -mx-4 -mt-7 rounded-t-[28px] bg-[var(--background)] px-4 pt-5 min-[600px]:-mx-6 min-[600px]:px-6 lg:mx-0 lg:mt-0 lg:rounded-none lg:px-0 lg:pt-6">
      {children}
    </div>
  );
}

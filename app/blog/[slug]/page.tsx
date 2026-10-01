import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Icon } from "@/components/ui";
import { getLocale, getT } from "@/lib/locale";
import { fmtDate } from "@/lib/format";
import { abs } from "@/lib/site";
import { findNews, getNews, relatedNews } from "@/lib/news-feed";

export const revalidate = 21600;

/**
 * Field notes used to live under /blog too. They are gone, but their URLs were
 * indexed, so they land on the section index instead of a dead end.
 */
const RETIRED_POSTS = new Set([
  "traktoru-qonsundan-icareye-gotur",
  "mehsulunu-satisa-cixar",
  "aciq-sorgu-isi-sene-getirir",
  "odenis-niye-is-bitende-acilir",
  "fermachiai-ile-tanis-ol",
  "fermachi-niye-var",
]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = await findNews(slug);
  if (!item) return { title: "–", robots: { index: false, follow: false } };

  return {
    title: item.title,
    description: item.excerpt,
    alternates: { canonical: `/blog/${item.slug}` },
    openGraph: {
      type: "article",
      title: item.title,
      description: item.excerpt,
      url: abs(`/blog/${item.slug}`),
      images: item.image ? [{ url: item.image }] : undefined,
      publishedTime: item.iso,
    },
  };
}

export default async function NewsItemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // 308, not 307: these are gone for good, so the old URL should stop
  // being crawled rather than being rechecked forever.
  if (RETIRED_POSTS.has(slug)) permanentRedirect("/blog");

  const item = await findNews(slug);
  if (!item) notFound();

  const [all, t, locale] = await Promise.all([getNews(), getT(), getLocale()]);
  const others = relatedNews(item, all);
  const meta = (source: string, iso: string) => (
    <div className="truncate text-xs font-semibold text-[var(--primary)]">
      {source} · {fmtDate(iso, locale)}
    </div>
  );

  return (
    // A reading-width article, with the other stories beside it on a laptop
    // (below it on a phone, as in the app).
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-8">
      <PageHeader title={t.nav.news} />

      <article className="mx-auto max-w-[720px] lg:mx-0">
        {item.image && (
          // The whole picture, never cropped: publishers put text in them.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" className="block h-auto w-full rounded-[20px] bg-[var(--border-soft)]" />
        )}
        <div className="mt-3">{meta(item.source, item.iso)}</div>
        <h1 className="mt-2 text-[22px] font-extrabold leading-[1.25]">{item.title}</h1>
        <div className="mt-3 space-y-3">
          {item.body.map((paragraph, i) => (
            <p key={i} className="text-[15px] leading-[1.6]">
              {paragraph}
            </p>
          ))}
        </div>

        {/* The story belongs to its publisher; we carry a lead and send the
            reader on. nofollow because we are not vouching for the source. */}
        <a
          href={item.sourceUrl}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="btn btn-outline mt-4 w-full justify-center"
        >
          <Icon name="share" size={18} />
          Mənbə: {item.source}
        </a>
      </article>

      {others.length > 0 && (
        <aside className="mx-auto mt-8 max-w-[720px] lg:sticky lg:top-4 lg:mx-0 lg:mt-0">
          <h2 className="mb-2 text-[15px] font-bold">Digər xəbərlər</h2>
          <div className="space-y-3">
            {others.map((n) => (
              <Link
                key={n.slug}
                href={`/blog/${n.slug}`}
                className="flex h-[88px] items-start gap-3 overflow-hidden rounded-[14px] border border-[var(--border)] bg-[var(--card)] p-2 transition-transform duration-150 active:scale-[0.98]"
              >
                <span className="h-[72px] w-24 shrink-0 overflow-hidden rounded-[10px] bg-[var(--primary-soft)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={n.image} alt="" className="h-full w-full object-cover" />
                </span>
                <span className="min-w-0 flex-1">
                  {meta(n.sourceShort, n.iso)}
                  <span className="mt-1 line-clamp-3 text-[13px] font-bold leading-[1.3]">{n.title}</span>
                </span>
              </Link>
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { PageHeader } from "@/components/AppShell";
import { Card } from "@/components/ui";
import { abs } from "@/lib/site";
import { findNews, getNews } from "@/lib/news-feed";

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

  const others = (await getNews()).filter((n) => n.slug !== item.slug).slice(0, 3);

  return (
    <div>
      <div className="text-sm text-[var(--muted)] mb-2">
        <Link href="/blog" className="hover:text-[var(--foreground)]">
          Aqrar xəbərlər
        </Link>
      </div>

      <PageHeader title={item.title} subtitle={`${item.source} · ${item.date}`} />

      <Card className="overflow-hidden">
        {item.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.image} alt="" className="w-full max-h-[420px] object-cover" />
        )}
        <div className="p-5 space-y-4">
          {item.body.map((paragraph, i) => (
            <p key={i} className="text-[15px] leading-relaxed">
              {paragraph}
            </p>
          ))}

          {/* The story belongs to its publisher; we carry a lead and send the
              reader on. nofollow because we are not vouching for the source. */}
          <a
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="btn btn-outline btn-sm"
          >
            Mənbə: {item.source}
          </a>
        </div>
      </Card>

      {others.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 text-sm font-semibold">Digər xəbərlər</div>
          <div className="grid gap-4 sm:grid-cols-3">
            {others.map((n) => (
              <Link key={n.slug} href={`/blog/${n.slug}`} className="group block">
                <Card className="overflow-hidden h-full">
                  <div className="h-28 bg-[var(--border-soft)] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={n.image} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div className="p-3">
                    <div className="text-[11px] text-[var(--muted)]">{n.date}</div>
                    <h3 className="mt-1 text-sm font-semibold leading-snug group-hover:text-[var(--primary)]">
                      {n.title}
                    </h3>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

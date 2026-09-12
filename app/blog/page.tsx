import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/AppShell";
import { Card, Empty } from "@/components/ui";
import { getNews } from "@/lib/news-feed";

// Re-scrape at most every six hours (ISR), the same cadence the marketing site
// used. A dead source falls back to the bundled snapshot rather than an error.
export const revalidate = 21600;

export const metadata: Metadata = {
  title: "Aqrar xəbərlər",
  description:
    "Azərbaycanın aqrar sektorundan seçmə xəbərlər. Hər xəbərin mənbəyi göstərilib.",
  alternates: { canonical: "/blog" },
};

export default async function NewsIndexPage() {
  const items = await getNews();
  const [lead, ...rest] = items;

  return (
    <div>
      <PageHeader
        title="Aqrar xəbərlər"
        subtitle="Sektordan seçilmiş xəbərlər. Hər birinin mənbəyi göstərilib."
      />

      {items.length === 0 ? (
        <Card className="p-4">
          <Empty icon="tag" title="Hələ xəbər yoxdur" />
        </Card>
      ) : (
        <>
          <Link href={`/blog/${lead.slug}`} className="block group">
            <Card className="overflow-hidden">
              <div className="grid md:grid-cols-[1.4fr_1fr]">
                <div className="relative h-56 md:h-72 bg-[var(--border-soft)] overflow-hidden">
                  {/* Plain <img> on purpose: the images are on the publishers'
                      own hosts, which next/image would need configured. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lead.image}
                    alt=""
                    className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5">
                  <div className="text-xs text-[var(--muted)]">
                    {lead.sourceShort} · {lead.date}
                  </div>
                  <h2 className="mt-2 text-xl font-semibold leading-snug group-hover:text-[var(--primary)]">
                    {lead.title}
                  </h2>
                  <p className="mt-3 text-sm text-[var(--muted)]">{lead.excerpt}</p>
                </div>
              </div>
            </Card>
          </Link>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((n) => (
              <Link key={n.slug} href={`/blog/${n.slug}`} className="group block">
                <Card className="overflow-hidden h-full">
                  <div className="h-36 bg-[var(--border-soft)] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={n.image}
                      alt=""
                      className="w-full h-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <div className="text-xs text-[var(--muted)]">
                      {n.sourceShort} · {n.date}
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold leading-snug group-hover:text-[var(--primary)]">
                      {n.title}
                    </h3>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

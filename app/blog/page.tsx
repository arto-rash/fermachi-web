import type { Metadata } from "next";
import { PageHeader } from "@/components/AppShell";
import { Empty } from "@/components/ui";
import { getT } from "@/lib/locale";
import { getNews } from "@/lib/news-feed";
import { NewsBrowser, type NewsCard } from "./NewsBrowser";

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
  const [items, t] = await Promise.all([getNews(), getT()]);
  // Only what a card needs: the article bodies stay on the server.
  const cards: NewsCard[] = items.map(({ slug, title, excerpt, iso, source, sourceShort, image }) => ({
    slug,
    title,
    excerpt,
    iso,
    source,
    sourceShort,
    image,
  }));

  return (
    <div>
      <PageHeader title={t.nav.news} />
      {items.length === 0 ? <Empty icon="news" title="Hələ xəbər yoxdur" /> : <NewsBrowser items={cards} />}
    </div>
  );
}

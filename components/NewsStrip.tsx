import { HomeCard } from "@/components/HomeCard";
import { getT } from "@/lib/locale";
import { getNews } from "@/lib/news-feed";

/** The latest agrarian headline, and a tap to the news (the app's NewsBanner).
 *  Nothing to show when the feed is down: the card just steps aside. */
export async function NewsStrip() {
  const [t, items] = await Promise.all([getT(), getNews()]);
  const latest = items[0];
  if (!latest) return null;
  return <HomeCard href="/blog" icon="news" title={t.nav.news} subtitle={latest.title} />;
}

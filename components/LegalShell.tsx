import Link from "next/link";
import { BrandMark } from "./BrandMark";
import { LocaleToggle } from "./LocaleToggle";

/**
 * The public frame shared by /privacy and /terms: the brand bar, then on a
 * laptop a sticky table of contents beside the text (kept at a readable
 * width). On a phone the contents list is hidden and the text runs alone.
 */
export function LegalShell({
  brand,
  title,
  updated,
  contentsLabel,
  toc,
  children,
}: {
  brand: string;
  title: string;
  updated: string;
  contentsLabel: string;
  /** Section anchors (`id`) and their headings, in reading order. */
  toc: { id: string; heading: string }[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4 lg:max-w-[1200px]">
          <Link href="/" className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
            <BrandMark size={28} />
            {brand}
          </Link>
          <LocaleToggle />
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-6 py-10 lg:grid lg:max-w-[1200px] lg:grid-cols-[240px_minmax(0,720px)] lg:items-start lg:gap-12">
        {toc.length > 0 && (
          <nav aria-label={contentsLabel} className="hidden lg:sticky lg:top-6 lg:block">
            <div className="text-[11px] font-bold uppercase tracking-[0.5px] text-[var(--muted)]">{contentsLabel}</div>
            <ol className="mt-3 space-y-1 border-l border-[var(--border)]">
              {toc.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="-ml-px block border-l-2 border-transparent py-1 pl-3 text-[13px] leading-snug text-[var(--muted)] hover:border-[var(--primary)] hover:text-[var(--foreground)]"
                  >
                    {s.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
        <main className={toc.length === 0 ? "lg:col-start-2" : ""}>
          <h1 className="text-3xl font-bold text-[var(--foreground)]">{title}</h1>
          {updated && <p className="mt-1 text-sm text-[var(--muted)]">{updated}</p>}
          {children}
        </main>
      </div>
    </div>
  );
}

/**
 * Give every <h2> in sanitized legal HTML an anchor id and list them, so the
 * contents column can link to each section. Headings that already carry an
 * id keep it.
 */
export function anchorHeadings(html: string): { html: string; toc: { id: string; heading: string }[] } {
  const toc: { id: string; heading: string }[] = [];
  const out = html.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/gi, (whole, attrs: string | undefined, inner: string) => {
    const heading = inner.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
    if (!heading) return whole;
    const existing = attrs?.match(/\sid=["']([^"']+)["']/i)?.[1];
    const id = existing ?? `s-${toc.length + 1}`;
    toc.push({ id, heading });
    return existing ? whole : `<h2${attrs ?? ""} id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

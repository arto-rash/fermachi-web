import { LegalShell } from "./LegalShell";
import type { LegalDoc } from "@/lib/legal";

/** /privacy and /terms from the bundled copy (the fallback when the API is down). */
export function LegalPage({ doc, brand, contentsLabel }: { doc: LegalDoc; brand: string; contentsLabel: string }) {
  const toc = doc.sections.map((s, i) => ({ id: `s-${i + 1}`, heading: s.heading }));
  return (
    <LegalShell brand={brand} title={doc.title} updated={doc.updated} contentsLabel={contentsLabel} toc={toc}>
      <p className="mt-6 leading-relaxed text-[var(--foreground)]">{doc.intro}</p>

      <div className="mt-8 space-y-8">
        {doc.sections.map((s, i) => (
          <section key={s.heading} id={toc[i].id} className="scroll-mt-6">
            <h2 className="text-lg font-semibold text-[var(--foreground)]">{s.heading}</h2>
            <div className="mt-2 space-y-2">
              {s.paragraphs.map((p, j) => (
                <p key={j} className="leading-relaxed text-[15px] text-[var(--foreground)]/90">
                  {p}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </LegalShell>
  );
}

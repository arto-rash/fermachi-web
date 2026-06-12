import Link from "next/link";
import { LocaleToggle } from "./LocaleToggle";
import type { LegalDoc } from "@/lib/legal";

/** Shared public layout for /privacy and /terms. */
export function LegalPage({ doc, brand }: { doc: LegalDoc; brand: string }) {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="border-b border-[var(--border)] bg-white">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-semibold text-[var(--foreground)]">
            <span className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#1f6b3a] text-white font-bold">
              H
            </span>
            {brand}
          </Link>
          <LocaleToggle />
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-[var(--foreground)]">{doc.title}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{doc.updated}</p>
        <p className="mt-6 leading-relaxed text-[var(--foreground)]">{doc.intro}</p>

        <div className="mt-8 space-y-8">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="text-lg font-semibold text-[var(--foreground)]">{s.heading}</h2>
              <div className="mt-2 space-y-2">
                {s.paragraphs.map((p, i) => (
                  <p key={i} className="leading-relaxed text-[15px] text-[var(--foreground)]/90">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}

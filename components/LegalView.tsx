import Link from "next/link";
import { LocaleToggle } from "./LocaleToggle";

/**
 * Public layout for /privacy and /terms when the content is the dynamic,
 * admin-edited HTML (already sanitized server-side). Mirrors LegalPage's header.
 */
export function LegalView({
  title,
  updatedLabel,
  html,
  brand,
}: {
  title: string;
  updatedLabel: string;
  html: string;
  brand: string;
}) {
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
        <h1 className="text-3xl font-bold text-[var(--foreground)]">{title}</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">{updatedLabel}</p>

        {/* Body is sanitized HTML from the admin editor (HTMLPurifier on save). */}
        <div
          className="mt-8 text-[15px] leading-relaxed text-[var(--foreground)]/90 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-[var(--foreground)] [&_h3]:mt-6 [&_h3]:mb-1 [&_h3]:font-semibold [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_a]:text-[#1f6b3a] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--border)] [&_blockquote]:pl-4 [&_blockquote]:italic [&_hr]:my-6 [&_hr]:border-[var(--border)]"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </main>
    </div>
  );
}

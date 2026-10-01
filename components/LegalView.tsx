import { LegalShell, anchorHeadings } from "./LegalShell";

/**
 * /privacy and /terms when the content is the dynamic, admin-edited HTML
 * (already sanitized server-side). Its <h2> headings feed the contents column.
 */
export function LegalView({
  title,
  updatedLabel,
  html,
  brand,
  contentsLabel,
}: {
  title: string;
  updatedLabel: string;
  html: string;
  brand: string;
  contentsLabel: string;
}) {
  const doc = anchorHeadings(html);
  return (
    <LegalShell brand={brand} title={title} updated={updatedLabel} contentsLabel={contentsLabel} toc={doc.toc}>
      {/* Body is sanitized HTML from the admin editor (HTMLPurifier on save). */}
      <div
        className="mt-8 text-[15px] leading-relaxed text-[var(--foreground)]/90 [&_h2]:mt-8 [&_h2]:mb-2 [&_h2]:scroll-mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-[var(--foreground)] [&_h3]:mt-6 [&_h3]:mb-1 [&_h3]:font-semibold [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_a]:text-[var(--primary)] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--border)] [&_blockquote]:pl-4 [&_blockquote]:italic [&_hr]:my-6 [&_hr]:border-[var(--border)]"
        dangerouslySetInnerHTML={{ __html: doc.html }}
      />
    </LegalShell>
  );
}

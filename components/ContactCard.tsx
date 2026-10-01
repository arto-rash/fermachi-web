import { Card, Icon } from "@/components/ui";
import type { ContactSettings, SocialLink } from "@/lib/api-types";

const PLATFORM_LABEL: Record<SocialLink["platform"], string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  whatsapp: "WhatsApp",
  telegram: "Telegram",
  tiktok: "TikTok",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  x: "X",
  website: "Website",
};

/** Digits-only, for tel:/wa.me links. */
function digits(v: string): string {
  return v.replace(/[^\d]/g, "");
}

/**
 * The admin-managed contact block (phone, email, WhatsApp, address, socials),
 * as tappable rows. Server component; pass the result of getContact().
 */
export function ContactCard({
  contact,
  title,
}: {
  contact: ContactSettings;
  title: string;
}) {
  const rows: { icon: Parameters<typeof Icon>[0]["name"]; label: string; href: string }[] = [];
  if (contact.phone) rows.push({ icon: "megaphone", label: contact.phone, href: `tel:${digits(contact.phone)}` });
  if (contact.whatsapp) rows.push({ icon: "chat", label: contact.whatsapp, href: `https://wa.me/${digits(contact.whatsapp)}` });
  if (contact.email) rows.push({ icon: "doc", label: contact.email, href: `mailto:${contact.email}` });
  if (contact.address) rows.push({ icon: "pin", label: contact.address, href: "" });

  const socials = contact.socials.filter((s) => s.url);
  if (rows.length === 0 && socials.length === 0) return null;

  return (
    <Card className="p-5">
      <div className="font-semibold text-base mb-3">{title}</div>
      <div className="space-y-1.5">
        {rows.map((r, i) =>
          r.href ? (
            <a key={i} href={r.href} className="flex items-center gap-3 py-1.5 hover:text-[var(--primary)]">
              <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                <Icon name={r.icon} size={18} />
              </span>
              <span className="text-sm">{r.label}</span>
            </a>
          ) : (
            <div key={i} className="flex items-center gap-3 py-1.5">
              <span className="w-9 h-9 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center">
                <Icon name={r.icon} size={18} />
              </span>
              <span className="text-sm text-[var(--muted)]">{r.label}</span>
            </div>
          ),
        )}
      </div>
      {socials.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-4">
          {socials.map((s, i) => (
            <a
              key={i}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-[var(--border)] px-3.5 py-1.5 text-sm font-medium hover:bg-[var(--border-soft)]"
            >
              {PLATFORM_LABEL[s.platform] ?? s.platform}
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}

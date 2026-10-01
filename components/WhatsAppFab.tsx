"use client";

import { Icon } from "./ui";

export function WhatsAppHeaderLink({ phone, label }: { phone: string; label: string }) {
  const digits = phone.replace(/[^\d]/g, "");
  if (!digits) return null;
  // The app's Home header button: a 32px WhatsApp circle on a 48px target.
  return (
    <a
      href={`https://wa.me/${digits}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="grid h-12 w-12 place-items-center rounded-full active:opacity-60"
    >
      <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--whatsapp)] text-white">
        <Icon name="whatsapp" size={20} />
      </span>
    </a>
  );
}

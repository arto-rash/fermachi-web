"use client";

import { useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import { Icon } from "@/components/ui";
import type { ListingContact } from "@/lib/api-types";
import { revealContactAction } from "./actions";

/**
 * "Show contact" for an imported listing.
 *
 * The details are fetched on the click, never rendered with the page: that is
 * the whole point of the separate endpoint. A crawler reading this page finds a
 * button, not a phone book.
 */
export function ContactReveal({ listingId }: { listingId: number }) {
  const t = useT();
  const [contact, setContact] = useState<ListingContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function reveal() {
    start(async () => {
      const res = await revealContactAction(listingId);
      if (!res.ok) {
        setError(res.message);
        return;
      }
      setError(null);
      setContact(res.contact);
    });
  }

  if (!contact) {
    return (
      <div>
        <button
          type="button"
          onClick={reveal}
          disabled={pending}
          className="btn btn-primary w-full justify-center disabled:opacity-50"
        >
          {pending ? "…" : t.external.showContact}
        </button>
        <p className="text-xs text-[var(--muted)] mt-2 text-center">
          {error ?? t.external.contactHint}
        </p>
      </div>
    );
  }

  const nothing =
    contact.phones.length === 0 && !contact.email && !contact.website;

  return (
    <div className="space-y-2">
      {nothing && <p className="text-sm text-[var(--muted)]">{t.external.noContact}</p>}

      {contact.phones.map((p) =>
        p.tel ? (
          <a
            key={p.display}
            href={`tel:${p.tel}`}
            className="btn btn-primary w-full justify-center gap-2"
          >
            <Icon name="chat" size={16} /> {p.display}
          </a>
        ) : (
          // Not a dialable number (short codes and typos exist upstream), so
          // show the text rather than a link that goes nowhere.
          <div key={p.display} className="text-sm font-medium text-center py-2">
            {p.display}
          </div>
        ),
      )}

      {contact.email && (
        <a
          href={`mailto:${contact.email}`}
          className="btn btn-outline w-full justify-center gap-2 break-all"
        >
          {contact.email}
        </a>
      )}

      {contact.website && (
        <a
          href={contact.website}
          target="_blank"
          rel="noopener noreferrer nofollow"
          className="btn btn-outline w-full justify-center gap-2"
        >
          {contact.website.replace(/^https?:\/\//, "")}
        </a>
      )}

      {contact.address && (
        <p className="text-xs text-[var(--muted)] pt-1">{contact.address}</p>
      )}

      {contact.delivery_cities.length > 0 && (
        <p className="text-xs text-[var(--muted)]">
          {t.external.deliversTo}: {contact.delivery_cities.join(", ")}
        </p>
      )}
    </div>
  );
}

"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Listing } from "@/lib/api-types";
import { celebrate } from "@/lib/celebrate";
import { approveListingAction, rejectListingAction } from "../actions";

type Labels = {
  photos: string;
  photosHint: string;
  removed: string;
  details: string;
  seller: string;
  category: string;
  price: string;
  message: string;
  messagePlaceholder: string;
  photosReason: string;
  photosReasonPlaceholder: string;
  needPhotosReason: string;
  needRejectMessage: string;
  approve: string;
  reject: string;
};

export function ListingReview({
  listing,
  labels,
  priceText,
  categoryText,
  auctionRows,
  auctionTitle,
  auctionNote,
}: {
  listing: Listing;
  labels: Labels;
  priceText: string;
  categoryText: string;
  /** Present only for a lot: the terms the seller set for the run. */
  auctionRows?: { label: string; value: string }[];
  auctionTitle?: string;
  auctionNote?: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [removed, setRemoved] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState("");
  const [photosReason, setPhotosReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const photos = listing.photos?.length ? listing.photos : listing.photo_url ? [listing.photo_url] : [];
  const removedCount = photos.filter((p) => removed[p]).length;

  const approve = () => {
    // Removing photos requires a reason the seller will be notified about.
    if (removedCount > 0 && !photosReason.trim()) {
      setError(labels.needPhotosReason);
      return;
    }
    start(async () => {
      setError(null);
      const r = await approveListingAction(
        listing.id,
        message,
        photos.filter((p) => !removed[p]),
        removedCount > 0 ? photosReason : undefined,
      );
      if (!r.ok) {
        setError(r.message);
        return;
      }
      celebrate();
      setTimeout(() => router.push("/admin/listings"), 750);
    });
  };
  const reject = () => {
    // The seller sees the reject reason as a notification, so it's required.
    if (!message.trim()) {
      setError(labels.needRejectMessage);
      return;
    }
    start(async () => {
      setError(null);
      const r = await rejectListingAction(listing.id, message);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      router.push("/admin/listings");
    });
  };

  return (
    <div className="space-y-6">
      {photos.length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-semibold">{labels.photos}</h3>
          <p className="mb-2 text-xs text-[var(--muted)]">{labels.photosHint}</p>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {photos.map((p) => {
              const isRemoved = !!removed[p];
              return (
                <button
                  type="button"
                  key={p}
                  onClick={() => setRemoved((r) => ({ ...r, [p]: !r[p] }))}
                  className="relative aspect-square overflow-hidden rounded-lg border border-[var(--border)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p} alt="" className={`h-full w-full object-cover ${isRemoved ? "opacity-30" : ""}`} />
                  {isRemoved && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="badge badge-red">{labels.removed}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
        <h3 className="mb-2 text-sm font-semibold">{labels.details}</h3>
        <dl className="space-y-1.5 text-sm">
          <Row label={labels.seller} value={listing.provider?.name ?? ""} />
          <Row label={labels.category} value={categoryText} />
          <Row label={labels.price} value={priceText} />
        </dl>
        {listing.description ? <p className="mt-3 text-sm text-[var(--foreground)]">{listing.description}</p> : null}
      </div>

      {auctionRows && auctionRows.length > 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
          <h3 className="mb-2 text-sm font-semibold">{auctionTitle}</h3>
          <dl className="space-y-1.5 text-sm">
            {auctionRows.map((r) => (
              <Row key={r.label} label={r.label} value={r.value} />
            ))}
          </dl>
          {/* Approving starts the clock, so it is not just a visibility switch. */}
          {auctionNote && <p className="mt-3 text-xs text-[var(--muted)]">{auctionNote}</p>}
        </div>
      )}

      {removedCount > 0 && (
        <div className="rounded-xl border border-[color-mix(in_srgb,var(--accent)_45%,transparent)] bg-[var(--amber-soft)] p-4">
          <label className="mb-1 block text-sm font-medium text-[var(--amber)]">
            {labels.photosReason} <span className="text-[var(--danger)]">*</span>
          </label>
          <textarea
            value={photosReason}
            onChange={(e) => setPhotosReason(e.target.value)}
            placeholder={labels.photosReasonPlaceholder}
            rows={2}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          />
        </div>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium">{labels.message}</label>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={labels.messagePlaceholder}
          rows={2}
          className="w-full rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <div className="rounded-lg border border-[color-mix(in_srgb,var(--danger)_35%,transparent)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--red)]">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <button type="button" onClick={approve} disabled={pending} className="btn btn-primary btn-lg">
          ✓ {labels.approve}
        </button>
        <button type="button" onClick={reject} disabled={pending} className="btn btn-outline btn-lg">
          {labels.reject}
        </button>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-[var(--muted)]">{label}</dt>
      <dd className="text-right font-medium">{value}</dd>
    </div>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/LocaleProvider";
import { rateSupportAction } from "@/app/support/actions";

/**
 * Shown after an admin resolves the member's support thread (#29): a star rating
 * + optional feedback. Submitting records it and routes the member home.
 */
export function SupportRatePrompt() {
  const t = useT();
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [dismissed, setDismissed] = useState(false);
  const [pending, start] = useTransition();

  if (dismissed) return null;

  function submit() {
    if (rating === 0 || pending) return;
    start(async () => {
      await rateSupportAction(rating, feedback.trim() || null);
      router.push("/");
    });
  }

  return (
    <div className="border-t p-4">
      <div className="mx-auto max-w-md text-center">
        <div className="text-base font-bold text-[var(--foreground)]">{t.support.rateTitle}</div>
        <div className="mt-1 text-sm text-[var(--muted)]">{t.support.rateSubtitle}</div>
        <div className="mt-3 flex justify-center gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              onMouseLeave={() => setHover(0)}
              aria-label={`${n}`}
              className="text-3xl leading-none"
              style={{ color: n <= (hover || rating) ? "var(--star)" : "var(--border)" }}
            >
              {n <= (hover || rating) ? "★" : "☆"}
            </button>
          ))}
        </div>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder={t.support.rateFeedbackPlaceholder}
          rows={2}
          className="mt-3 w-full resize-none rounded-lg border px-3 py-2 text-sm"
        />
        <div className="mt-3 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={submit}
            disabled={rating === 0 || pending}
            className="btn btn-primary disabled:opacity-50"
          >
            {t.support.rateSubmit}
          </button>
          <button type="button" onClick={() => setDismissed(true)} className="text-sm text-[var(--muted)] hover:underline">
            {t.support.rateLater}
          </button>
        </div>
      </div>
    </div>
  );
}

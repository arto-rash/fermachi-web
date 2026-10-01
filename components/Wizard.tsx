"use client";

import type { ReactNode } from "react";
import { useT } from "@/components/LocaleProvider";
import { BottomActionBar } from "@/components/BottomActionBar";
import { Icon, type IconName } from "@/components/ui";

/** Wizard chrome from the app (widgets/stepper.dart): numbered dots joined by
 *  a line, one decision per screen, Back + one big action in a bottom bar. */
export function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center justify-center py-2" aria-label={`${step} / ${total}`}>
      {Array.from({ length: total }, (_, i) => {
        const n = i + 1;
        const done = n < step;
        const current = n === step;
        return (
          <div key={n} className="flex items-center">
            {i > 0 && <span className={`h-[3px] w-[26px] rounded-sm ${n <= step ? "bg-[var(--primary)]" : "bg-[var(--border)]"}`} />}
            <span
              className={`grid h-[30px] w-[30px] place-items-center rounded-full text-[13px] font-extrabold ${
                done
                  ? "bg-[var(--primary)] text-[var(--primary-foreground)]"
                  : current
                    ? "border-2 border-[var(--primary)] bg-[var(--primary-soft)] text-[var(--primary)]"
                    : "bg-[var(--border-soft)] text-[var(--muted)]"
              }`}
            >
              {done ? <Icon name="check" size={16} /> : n}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function StepTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-[22px] font-extrabold tracking-[-0.3px]">{children}</h2>;
}

/** One line of a confirmation summary: icon tile, label, value. */
export function SummaryRow({ icon, label, value }: { icon: IconName; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-xl bg-[var(--primary-soft)] text-[var(--primary)]">
        <Icon name={icon} filled size={16} />
      </span>
      <span className="w-[92px] shrink-0 text-[13px] text-[var(--muted)]">{label}</span>
      <span className="line-clamp-2 min-w-0 flex-1 text-[15px] font-semibold">{value}</span>
    </div>
  );
}

/** Back (optional) + the primary action. Fixed at the bottom on phones and
 *  tablets; on a laptop it closes the form instead. */
export function WizardBar({
  onBack,
  nextLabel,
  nextIcon,
  onNext,
  disabled = false,
  loading = false,
  rail = true,
}: {
  onBack?: () => void;
  nextLabel: string;
  nextIcon?: IconName;
  onNext: () => void;
  disabled?: boolean;
  loading?: boolean;
  /** False on screens without the navigation rail (sign-up). */
  rail?: boolean;
}) {
  const t = useT();
  const row = (
    <div className="flex gap-2">
      {onBack && (
        <button type="button" onClick={onBack} className="btn btn-outline">
          <Icon name="chevronForward" size={18} className="rotate-180" />
          {t.common.back}
        </button>
      )}
      <button type="button" onClick={onNext} disabled={disabled || loading} className="btn btn-primary flex-1 justify-center disabled:opacity-50">
        {loading ? (
          <span className="h-[18px] w-[18px] animate-spin rounded-full border-2 border-current border-t-transparent" />
        ) : (
          nextIcon && <Icon name={nextIcon} filled size={18} />
        )}
        {nextLabel}
      </button>
    </div>
  );
  return (
    <>
      <div className="mt-6 hidden border-t border-[var(--border)] pt-4 lg:block">{row}</div>
      <BottomActionBar rail={rail}>{row}</BottomActionBar>
    </>
  );
}

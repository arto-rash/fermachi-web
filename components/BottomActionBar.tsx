import type { ReactNode } from "react";

/**
 * The app's fixed bottom action on a pushed screen (order this, continue):
 * a card-coloured bar with a top border. Phones and tablets only; on a laptop
 * the action lives in the page's side column. While it's on screen the tab
 * bar steps aside (see .bottom-action-bar in globals.css). `rail={false}` on
 * screens without the tablet navigation rail (sign-up).
 */
export function BottomActionBar({ children, rail = true }: { children: ReactNode; rail?: boolean }) {
  return (
    <>
      {/* Keeps the last card clear of the bar. */}
      <div className={`h-20 lg:hidden ${rail ? "hidden min-[600px]:block" : ""}`} aria-hidden />
      <div className={`bottom-action-bar fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--card)] px-4 pt-4 pb-[max(12px,env(safe-area-inset-bottom))] ${rail ? "min-[600px]:left-20" : ""} lg:hidden`}>
        {children}
      </div>
    </>
  );
}

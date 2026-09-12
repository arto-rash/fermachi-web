import type { Metadata } from "next";
import { Suspense } from "react";
import { PayReturn } from "./PayReturn";

// United Payment sends the buyer's browser here after the hosted checkout. The
// client component confirms the escrow (web buyers are authed) and, for a buyer
// who paid on their phone, just reassures them to return to the app (the mobile
// poll + webhook settle it).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  // Not a search result: where a card redirect lands, always with a one-off reference.
  robots: { index: false, follow: false },
};

export default function PayReturnPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Suspense>
        <PayReturn />
      </Suspense>
    </div>
  );
}

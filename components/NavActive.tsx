"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type NavActive = {
  /** The href the user just clicked, used to highlight optimistically while a
   *  (blocking, dynamic) navigation is still in flight. Null when settled. */
  target: string | null;
  setTarget: (href: string | null) => void;
  pathname: string;
};

const NavActiveContext = createContext<NavActive>({
  target: null,
  setTarget: () => {},
  pathname: "",
});

/**
 * Makes sidebar highlighting optimistic. Our dashboard pages are dynamic and
 * navigate in a blocking way, so `usePathname()` (and therefore the active nav
 * item) doesn't move until the server responds — a 1–2s lag. This provider lets
 * a clicked link mark itself active immediately; the optimistic target is
 * cleared once the real pathname catches up, so it stays in sync.
 */
export function NavActiveProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const [target, setTarget] = useState<string | null>(null);

  // Navigation committed → fall back to the real pathname.
  useEffect(() => {
    setTarget(null);
  }, [pathname]);

  return (
    <NavActiveContext.Provider value={{ target, setTarget, pathname }}>
      {children}
    </NavActiveContext.Provider>
  );
}

export function useNavActive() {
  return useContext(NavActiveContext);
}

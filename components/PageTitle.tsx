"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * The screen title lives in the top bar, as in the app. Pages declare it with
 * <PageHeader title=…> (which renders <SetPageTitle>); the top bar falls back to
 * a per-route default until then.
 */
const Ctx = createContext<{ title: string | null; set: (t: string | null) => void }>({
  title: null,
  set: () => {},
});

export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ title: string | null; path: string }>({ title: null, path: "" });
  const pathname = usePathname() ?? "";
  // A title belongs to the page that set it: a stale one never leaks onto the next.
  const title = state.path === pathname ? state.title : null;
  return (
    <Ctx.Provider value={{ title, set: (t) => setState({ title: t, path: pathname }) }}>
      {children}
    </Ctx.Provider>
  );
}

export function usePageTitle() {
  return useContext(Ctx).title;
}

export function SetPageTitle({ title }: { title: string }) {
  const { set } = useContext(Ctx);
  const pathname = usePathname();
  useEffect(() => {
    set(title);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, pathname]);
  return null;
}

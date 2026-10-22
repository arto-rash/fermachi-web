"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

/**
 * The screen title lives in the top bar, as in the app. Pages declare it with
 * <PageHeader title=…> (which renders <SetPageTitle>); the top bar falls back to
 * a per-route default until then.
 */
const Ctx = createContext<{
  title: string | null;
  set: (t: string | null) => void;
  extra: ReactNode;
  setExtra: (n: ReactNode) => void;
}>({
  title: null,
  set: () => {},
  extra: null,
  setExtra: () => {},
});

export function PageTitleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ title: string | null; path: string }>({ title: null, path: "" });
  const [extraState, setExtraState] = useState<{ node: ReactNode; path: string }>({ node: null, path: "" });
  const pathname = usePathname() ?? "";
  // A title belongs to the page that set it: a stale one never leaks onto the next.
  const title = state.path === pathname ? state.title : null;
  const extra = extraState.path === pathname ? extraState.node : null;
  return (
    <Ctx.Provider
      value={{
        title,
        set: (t) => setState({ title: t, path: pathname }),
        extra,
        setExtra: (n) => setExtraState({ node: n, path: pathname }),
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Something a page puts in the top bar beside the bell (the weather chip on Əsas). */
export function useTopBarExtra() {
  return useContext(Ctx).extra;
}

export function SetTopBarExtra({ children }: { children: ReactNode }) {
  const { setExtra } = useContext(Ctx);
  const pathname = usePathname();
  useEffect(() => {
    setExtra(children);
    return () => setExtra(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  return null;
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

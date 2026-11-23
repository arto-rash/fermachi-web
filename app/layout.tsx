import type { Metadata, Viewport } from "next";
import "./globals.css";
import { cookies } from "next/headers";
import { getLocale } from "@/lib/locale";
import { THEME_COOKIE, parseTheme } from "@/lib/theme";
import { LocaleProvider } from "@/components/LocaleProvider";
import { VisitTracker } from "@/components/VisitTracker";
import { GoogleTagManager } from "@/components/GoogleTagManager";
import { ThemeSync } from "@/components/ThemeSync";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// resizes-content: the Android keyboard shrinks the layout viewport, so dvh-based
// layouts (chat) keep their composer visible instead of being covered.
export const viewport: Viewport = {
  width: "device-width",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f1e7" },
    { media: "(prefers-color-scheme: dark)", color: "#12160e" },
  ],
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

const DESCRIPTION = "Traktor çağır: yaxındakı traktor sahibləri qiymət təklif edir, sən birini seçirsən.";

export const metadata: Metadata = {
  // Resolves the file-based opengraph-image and every page's canonical to an
  // absolute URL on the host we actually serve from. It pointed at
  // app.fermachi.com, which now only redirects here.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Fermachi – Traktor çağır",
    // A page sets a short title; it renders as "MTZ Belarus 80 · Fermachi".
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "Fermachi – Traktor çağır",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  return (
    <html
      lang={locale}
      // "system" sets no attribute, so prefers-color-scheme decides.
      data-theme={theme === "system" ? undefined : theme}
      className="h-full antialiased"
      // ThemeSync may correct data-theme in the browser before React compares.
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <GoogleTagManager />
        <ThemeSync />
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <VisitTracker />
      </body>
    </html>
  );
}

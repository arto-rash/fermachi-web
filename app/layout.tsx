import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { LocaleProvider } from "@/components/LocaleProvider";
import { VisitTracker } from "@/components/VisitTracker";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// resizes-content: the Android keyboard shrinks the layout viewport, so dvh-based
// layouts (chat) keep their composer visible instead of being covered.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

const DESCRIPTION =
  "Marketplace fermerləri, texnika sahiblərini və idarəçiləri birləşdirən platforma.";

export const metadata: Metadata = {
  // Resolves the file-based opengraph-image and every page's canonical to an
  // absolute URL on the host we actually serve from. It pointed at
  // app.fermachi.com, which now only redirects here.
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Fermachi – Traktor marketplace",
    // A page sets a short title; it renders as "MTZ Belarus 80 · Fermachi".
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: SITE_URL,
    title: "Fermachi – Traktor marketplace",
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
  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <VisitTracker />
      </body>
    </html>
  );
}

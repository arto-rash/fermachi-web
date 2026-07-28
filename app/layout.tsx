import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { LocaleProvider } from "@/components/LocaleProvider";
import { VisitTracker } from "@/components/VisitTracker";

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

export const metadata: Metadata = {
  // Makes the file-based opengraph-image resolve to an absolute https URL.
  metadataBase: new URL("https://app.fermachi.com"),
  title: "Fermachi – Traktor marketplace",
  description:
    "Marketplace fermerləri, texnika sahiblərini və idarəçiləri birləşdirən platforma.",
  openGraph: {
    type: "website",
    siteName: "Fermachi",
    title: "Fermachi – Traktor marketplace",
    description:
      "Marketplace fermerləri, texnika sahiblərini və idarəçiləri birləşdirən platforma.",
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

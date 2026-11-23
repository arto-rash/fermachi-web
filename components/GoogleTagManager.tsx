"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useState } from "react";

const GTM_ID = "GTM-T7PVWCX4";

/**
 * Google Tag Manager for the marketing team (Shukurov Marketing Group): they
 * add the TikTok pixel, Meta and Analytics inside the container, so none of
 * those go into the code. The sign_up event is pushed from
 * app/register/RegisterWizard.tsx. Rendered once, from the root layout.
 *
 * Not on /admin: the admin's own visits are not ad traffic. Decided on the
 * page the tab opened with (admins land on /admin from "/" server-side);
 * once loaded, the container stays for the life of the tab.
 */
export function GoogleTagManager() {
  const pathname = usePathname();
  const [load] = useState(() => !pathname.startsWith("/admin"));
  if (!load) return null;
  return (
    <Script id="gtm" strategy="afterInteractive">{`
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');
`}</Script>
  );
}

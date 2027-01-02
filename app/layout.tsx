import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { STORE } from "@/lib/config";
import { EARLY_PRODUCTS } from "@/lib/early";
import { TITLES } from "@/lib/titles";

import { BottomTabBar, ScrollTopButton, SiteFooter, SiteHeader, WhatsAppButton } from "./chrome";
import { PageTitle } from "./lang";
import "./globals.css";

/* v1.51.0 — both faces are open licence and served by the shop itself: the
   Content-Security-Policy allows no other origin. */
const display = localFont({ src: "./fonts/oranienbaum.woff2", variable: "--font-oranienbaum", weight: "400", display: "swap" });
const text = localFont({ src: "./fonts/hanken-grotesk.woff2", variable: "--font-hanken", weight: "100 900", display: "swap" });

export const metadata: Metadata = {
  title: TITLES["/"].ms,
  description: "Pandangan Pertama, Milikmu Selamanya. Beli tudung bawal dan shawl chiffon ELFIA secara terus, dihantar ke seluruh Malaysia.",
  metadataBase: new URL(STORE.url),
  /* v1.4.0 — on a phone the store is meant to be kept on the home screen, so
     it declares itself app-capable. This is a bookmark that opens without the
     browser bar, not an app-store app. */
  appleWebApp: { capable: true, title: "ELFIA", statusBarStyle: "default" },
  openGraph: {
    title: "ELFIA OFFICIAL STORE",
    description: "Pandangan Pertama, Milikmu Selamanya. Tudung bawal dan shawl chiffon, dihantar ke seluruh Malaysia.",
    url: STORE.url,
    siteName: STORE.name,
    images: [{ url: "/brand/share.jpg", width: 1200, height: 630, alt: "ELFIA: Pandangan Pertama, Milikmu Selamanya" }],
    locale: "ms_MY",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

/* The tab bar sits on the phone's bottom edge, so the page must own the whole
   viewport width and never zoom on an input focus. */
export const viewport: Viewport = {
  themeColor: "#330a0f",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ms" className={`${display.variable} ${text.variable}`}>
      <body className="min-h-screen bg-elfia-cream font-sans text-elfia-ink antialiased">
        <script dangerouslySetInnerHTML={{ __html: EARLY_PRODUCTS }} />
        <PageTitle />
        <SiteHeader />
        {/* Every screen ends above the phone tab bar; on desktop there is no
            tab bar and the padding collapses.

            v1.13.0 — the footer moved INSIDE this wrapper. It used to sit
            after it, which was harmless while the footer was desktop-only
            (no tab bar there to clear). The CEO asked for a footer on the
            phone too, and outside the wrapper its last line would have been
            drawn underneath the tab bar — the exact fault v1.4.1 fixed for
            page content. */}
        <div className="pb-tabbar lg:pb-0">
          {children}
          <SiteFooter />
        </div>
        <WhatsAppButton />
        <ScrollTopButton />
        <BottomTabBar />
        {/* v1.2.0 — anonymous visit beacon for the ELFIA Traffic map.
            Sends ONLY the page path and the referrer; location is derived
            server-side from the network, and no cookie or ID is ever placed
            in the browser. text/plain keeps sendBeacon preflight-free, and a
            failed beacon fails silently — the shop never waits on it. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              `(function(){var t=0;var s=function(){var p=location.pathname+location.search;if(p===t)return;t=p;try{navigator.sendBeacon&&navigator.sendBeacon("/api/v1/t",new Blob([JSON.stringify({p:p,r:document.referrer||""})],{type:"text/plain"}))}catch(e){}};s();var w=history.pushState;history.pushState=function(){w.apply(this,arguments);setTimeout(s,0)};window.addEventListener("popstate",function(){setTimeout(s,0)})})();`,
          }}
        />
      </body>
    </html>
  );
}

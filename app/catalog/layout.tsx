import type { Metadata } from "next";

import { STORE } from "@/lib/config";
import { TITLES } from "@/lib/titles";

/**
 * Share preview for /catalog (v1.20.0).
 *
 * The CEO: "thumbnail must correctly fetch the page cover photo of the PDF."
 * When someone shares elfiaofficialstore.my/catalog on WhatsApp or social,
 * the card must show the catalog's own cover — not the generic campaign
 * photo the rest of the site previews with.
 *
 * A LAYOUT, not the page, carries this: the page is a client component (it
 * fetches live prices), and Next only reads `metadata` from server files.
 * The static export bakes these tags into catalog.html, which is what
 * WhatsApp's crawler reads — it runs no JavaScript.
 *
 * The image URL is the stable cover route rather than the file, so when the
 * portal gains catalog upload (v1.21.0) a new cover changes the preview with
 * no rebuild of this site.
 */
export const metadata: Metadata = {
  title: TITLES["/catalog"].ms,
  description:
    "Lookbook ELFIA, dengan harga terus dari kedai. Pandangan Pertama, Milikmu Selamanya — dihantar ke seluruh Malaysia.",
  openGraph: {
    title: "Katalog ELFIA",
    description: "Semua warna kami, dengan harga hari ini. Pandangan Pertama, Milikmu Selamanya.",
    url: `${STORE.url}/catalog`,
    siteName: STORE.name,
    images: [{ url: `${STORE.url}/api/v1/catalog-cover`, width: 1100, height: 1556 }],
    locale: "ms_MY",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Katalog ELFIA",
    description: "Semua warna kami, dengan harga hari ini.",
    images: [`${STORE.url}/api/v1/catalog-cover`],
  },
};

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return children;
}

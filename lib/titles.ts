import type { Bi } from "./lang";

/** v1.67.0 — the name of each page, in both languages. The page is built with
    the Bahasa Malaysia one (its layout's metadata); PageTitle in app/lang.tsx
    puts up the English one for whoever reads the shop in English. A product's
    page is named after the product. */
const at = (ms: string, en: string): Bi => ({ ms: `${ms} — ELFIA OFFICIAL STORE`, en: `${en} — ELFIA OFFICIAL STORE` });

export const TITLES = {
  "/": { ms: "ELFIA OFFICIAL STORE — bawal dan shawl, terus daripada ELFIA", en: "ELFIA OFFICIAL STORE — bawal and shawls, direct from ELFIA" },
  "/shop": at("Beli bawal dan shawl", "Shop bawal and shawls"),
  "/quick": at("Pesanan pantas", "Quick order"),
  "/categories": at("Koleksi", "Collections"),
  "/catalog": { ms: "Katalog ELFIA — semua warna, dengan harga hari ini", en: "ELFIA Catalog — every shade, with today's prices" },
  "/cart": at("Troli anda", "Your cart"),
  "/checkout": at("Pesanan anda", "Your order"),
  "/order": at("Pesanan anda", "Your order"),
  "/track": at("Jejak pesanan anda", "Track your order"),
  "/wishlist": at("Kegemaran", "Wishlist"),
  "/account": at("Akaun anda", "Your account"),
  "/about": at("Tentang kami", "About us"),
  "/contact": at("Hubungi kami", "Contact us"),
  "/policies": at("Polisi", "Policies"),
  "/shipping": at("Polisi penghantaran", "Shipping policy"),
  "/refund": at("Polisi bayaran balik & pembatalan", "Refund & cancellation policy"),
  "/terms": at("Terma & syarat", "Terms & conditions"),
  "/privacy": at("Polisi privasi", "Privacy policy"),
} as const satisfies Record<string, Bi>;

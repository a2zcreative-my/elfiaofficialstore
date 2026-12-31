import { splitName, type Product } from "./config";
import { shadeCard } from "./shade-card";

/** v1.66.0 — the shades are named in English, and the shop is read in Bahasa
    Malaysia. "biru" has to find ASH BLUE, and LUMI MIDNIGHT too, whose tone on
    the shade card is Deep Navy. */
const COLOURS: Record<string, RegExp> = {
  biru: /blue|navy|sky|periwinkle/, hijau: /green|mint|sage|olive|teal/, merah: /red|maroon/,
  "merah jambu": /pink|rose|blush/, ungu: /purple|lilac|lavender|violet|plum|mauve/, hitam: /black|ebony/,
  putih: /white|ivory/, kelabu: /grey|gray|silver|slate/, perak: /silver/, coklat: /brown|mocha|chestnut|\btan\b/,
  krim: /cream|ivory|champagne|beige/, kuning: /yellow/, emas: /gold/, oren: /orange/,
};
const tidy = (typed: string): string => typed.trim().toLowerCase().replace(/\s+/g, " ").replace(/^(warna|tudung) (?=.)/, "");

/** What was typed is in the product's own name, or is its colour. */
export function matchesShade(p: Product, typed: string): boolean {
  const q = tidy(typed), { shade } = splitName(p.name);
  return p.name.toLowerCase().includes(q)
    || (COLOURS[q]?.test(`${shade} ${shadeCard(shade)?.word ?? ""}`.toLowerCase()) ?? false);
}

/** …or in its code or description. */
export const matchesSearch = (p: Product, typed: string): boolean =>
  matchesShade(p, typed) || [p.sku, p.description].some((v) => (v ?? "").toLowerCase().includes(tidy(typed)));

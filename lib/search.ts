import { aboutOf } from "./about";
import { collectionKey, collectionLabel, splitName, type Product } from "./config";
import { fabricOf } from "./fabric";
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

/** v1.67.0 — what people type for a collection, where it is not the
    collection's own name. */
const ALSO: Record<string, string> = {
  shawls: "shawl", shal: "shawl", syal: "shawl", selendang: "shawl", bawals: "bawal", square: "bawal",
};
/** Everything here is one of these, so the word picks nothing out. */
const FILLER = /^(warna|tudung|hijab|scarf|scarves|kain|elfia)$/;

/** What was typed, as the things it asks for: "tudung bawal merah jambu" is
    bawal and merah jambu. */
function wordsOf(typed: string): string[] {
  const words = typed.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const two = `${words[i]} ${words[i + 1] ?? ""}`;
    if (COLOURS[two]) { out.push(two); i++; continue; }
    if (!FILLER.test(words[i]!)) out.push(ALSO[words[i]!] ?? words[i]!);
  }
  return out;
}

const inShade = (p: Product, w: string): boolean => {
  const { shade } = splitName(p.name);
  return p.name.toLowerCase().includes(w)
    || (COLOURS[w]?.test(`${shade} ${shadeCard(shade)?.word ?? ""}`.toLowerCase()) ?? false);
};

/** …or is the collection it is in, its cloth or its size. v1.67.0 — "shawl"
    found nothing in a shop with twelve of them: only the names were read, and
    a shawl's name is its colour. */
const inRange = (p: Product, w: string): boolean =>
  collectionKey(collectionLabel(p)).includes(w)
  || fabricOf(p).some(([, v]) => `${v.ms} ${v.en}`.toLowerCase().split(/[\s,]+/).includes(w));

/** What was typed is in the product's own name, or is its colour, its
    collection, its cloth or its size. Every word has to be. */
export const matchesShade = (p: Product, typed: string): boolean =>
  wordsOf(typed).every((w) => inShade(p, w) || inRange(p, w));

/** …or in its code or description. There a word counts only from its start:
    "emas" is also inside "kemas". */
export function matchesSearch(p: Product, typed: string): boolean {
  const about = aboutOf(p.description);
  const text = `${about?.ms ?? ""} ${about?.en ?? ""}`.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  return wordsOf(typed).every((w) => inShade(p, w) || inRange(p, w) || (p.sku ?? "").toLowerCase().includes(w)
    || w.split(" ").every((part) => text.some((x) => (COLOURS[w] ? x === part : part.length > 2 && x.startsWith(part)))));
}

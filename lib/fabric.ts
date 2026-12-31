import type { Product } from "./config";
import type { Bi } from "./lang";

/** v1.51.0 — cloth and size, as printed in the shop's own catalogue
    (public/lookbook, pages 2 and 4; the shades each page covers are on pages
    3 and 5). Matched by product code, never by collection: a new bawal may be
    another cloth, and then this says nothing. */
const same = (v: string): Bi => ({ ms: v, en: v });
const CLOTH: Bi = { ms: "Jenis kain", en: "Material" }, SIZE: Bi = { ms: "Saiz", en: "Size" };

const RANGES: { codes: RegExp; facts: [Bi, Bi][] }[] = [
  { codes: /^LUMI0(0[1-9]|10)$/, facts: [[CLOTH, same("Cotton Voile Premium")], [SIZE, same("Bidang 46")],
    [{ ms: "Rasa", en: "Feel" }, { ms: "Lembut dan sejuk, tidak terlalu licin", en: "Soft and cool, not too slippery" }]] },
  { codes: /^ELFIA0(0[1-9]|1[0-2])$/, facts: [[CLOTH, same("Chiffon Premium")], [SIZE, same("170 cm x 65 cm")], [{ ms: "Tepi", en: "Edge" }, same("Baby seam")]] },
];

export const fabricOf = (p: Product): [Bi, Bi][] =>
  RANGES.find((r) => r.codes.test(p.sku ?? ""))?.facts ?? [];

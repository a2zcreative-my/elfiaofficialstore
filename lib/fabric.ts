import type { Product } from "./config";

/** v1.51.0 — cloth and size, as printed in the shop's own catalogue
    (public/lookbook, pages 2 and 4; the shades each page covers are on pages
    3 and 5). Matched by product code, never by collection: a new bawal may be
    another cloth, and then this says nothing. */
const RANGES = [
  { codes: /^LUMI0(0[1-9]|10)$/, facts: [["Material", "Cotton Voile Premium"], ["Size", "Bidang 46"], ["Feel", "Soft and cool, not too slippery"]] },
  { codes: /^ELFIA0(0[1-9]|1[0-2])$/, facts: [["Material", "Chiffon Premium"], ["Size", "170 cm x 65 cm"], ["Edge", "Baby seam"]] },
] as const;

export const fabricOf = (p: Product): readonly (readonly [string, string])[] =>
  RANGES.find((r) => r.codes.test(p.sku ?? ""))?.facts ?? [];

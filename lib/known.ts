import KNOWN from "./known.json";

/** v1.67.0 — a product's own address: /p/shawl-ash-blue in place of /p?id=24.

    The site is built as plain files, so the pages that exist are the products
    in known.json, which scratch/make-photos.mjs writes from the live shop. A
    product added in the portal since is not in it: it opens at /p?id=N, as
    before, until the script is run again. An address never changes once it is
    in the file, even if the product is renamed, and every /p?id=N already
    shared still opens and moves on to the new address. */
export interface Known { id: number; slug: string; name: string; category: string; sku: string | null; image_key: string | null }

export const known: Known[] = KNOWN;
const SLUGS = new Map(known.map((p) => [p.id, p.slug]));

export const productPath = (id: number): string => {
  const slug = SLUGS.get(id);
  return slug ? `/p/${slug}` : `/p?id=${id}`;
};

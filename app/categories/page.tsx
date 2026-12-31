"use client";

/**
 * Collections — /categories (v1.4.0).
 *
 * The CEO's fourth screen. Her reference showed six named categories with item
 * counts; ELFIA's real catalogue is one Bawal range plus a Shawl category, so
 * the groups here are DERIVED from the live products (lib/config.ts, GROUPS)
 * and a group with nothing in it is simply not drawn. A shop that lists
 * "Bawal Cotton — 28 items" and then shows an empty shelf costs more trust
 * than it buys.
 *
 * v1.53.1 — the owner chose to have this page match the new product cards:
 * each collection is a large 3:4 photo on the linen, and the last one opens
 * the whole shop.
 */
import Link from "next/link";
import { useEffect, useState } from "react";

import { collectionsOf, fmtRM, isSoldOut, shadesOf, type Product } from "@/lib/config";

import { useLang } from "./../lang";
import { EmptyState, Skel, Spotlight, useDataRefresh } from "./../ui";

/** One photo per collection, never the same one twice while there is another
    to show: ELFIA Exclusive is picked from the Bawal, so taking the first of
    each drew the same shade side by side. In stock before sold out. */
function covers(groups: Product[][]): (string | null)[] {
  const used = new Set<string>();
  return groups.map((items) => {
    const keys = [...items].sort((a, b) => Number(isSoldOut(a)) - Number(isSoldOut(b)))
      .flatMap((p) => (p.image_key ? [p.image_key] : []));
    const key = keys.find((k) => !used.has(k)) ?? keys[0] ?? null;
    if (key) used.add(key);
    return key;
  });
}

const GRID = "mt-6 grid grid-cols-2 gap-x-2 gap-y-7 sm:gap-x-3.5 sm:gap-y-9 lg:grid-cols-4";

export default function CategoriesPage() {
  const { t } = useLang();
  const [products, setProducts] = useState<Product[] | null>(null);

  /* v1.16.0 — `refresh` re-runs this same fetch when the customer returns
     to the tab or 90s of reading has passed, so a price or discount changed
     in the portal reaches a page that is already open. */
  const refresh = useDataRefresh();
  useEffect(() => {
    void fetch("/api/v1/products")
      .then((r) => r.json())
      /* v1.65.0 — add-ons are offered beside an order, not as a collection. */
      .then((j: { products: Product[] }) => setProducts(shadesOf(j.products)))
      .catch(() => setProducts([]));
  }, [refresh]);

  const all = products ?? [];
  const rows = collectionsOf(all).map((g) => ({ g, items: all.filter(g.match) })).filter((r) => r.items.length > 0);
  const from = (items: Product[]) => Math.min(...items.map((p) => p.price_cents));
  const cards = [
    ...rows.map(({ g, items }) => ({ key: g.key, href: `/shop?c=${g.key}`, label: g.label, blurb: g.blurb, items })),
    { key: "everything", href: "/shop", label: t("Semua warna", "All shades"), blurb: undefined, items: all },
  ];
  const photos = covers(cards.map((card) => card.items));

  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-shop">
        <h1 className="text-elfia-ink">Pilih koleksi kegemaran anda</h1>
        <p className="mt-1.5 text-[15px] text-elfia-body">{t("Tekan satu koleksi untuk lihat semua warna di dalamnya.", "Choose a collection to see every shade in it.")}</p>

        {/* v1.44.0 — skeleton until the first fetch lands, on the same grid
            and in the same shape as the cards, so nothing shifts. */}
        {products === null && (
          <div className={GRID} aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <Skel className="aspect-[3/4] w-full" />
                <Skel className="mt-3 h-6 w-1/2" />
                <Skel className="mt-2 h-4 w-3/4" />
              </div>
            ))}
          </div>
        )}

        {rows.length > 0 && (
          <div className={GRID}>
            {cards.map(({ key, href, label, blurb, items }, i) => (
              <Link key={key} href={href} className="group block">
                <Spotlight k={photos[i] ?? null} alt="" close className="aspect-[3/4]" eager={i < 2}
                  sizes="(min-width: 1024px) 38vw, 75vw" />
                <span className="display mt-3 block text-xl leading-tight text-elfia-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 sm:text-2xl">
                  {label}
                </span>
                {/* v1.10.0 — a collection named in the portal carries no
                    blurb, and inventing one for it would be the shop putting
                    words in her mouth. The count line below says enough. */}
                {blurb && <span className="mt-0.5 block text-[13px] text-elfia-muted">{t(blurb)}</span>}
                <span className="mt-1 block text-[15px] text-elfia-body">
                  {t(`${items.length} produk · dari`, `${items.length} item${items.length === 1 ? "" : "s"} · from`)} <span className="font-semibold whitespace-nowrap text-elfia-deep">{fmtRM(from(items))}</span>
                </span>
              </Link>
            ))}
          </div>
        )}

        {products !== null && rows.length === 0 && (
          <div className="mt-5">
            <EmptyState icon="grid" title={t("Belum ada koleksi", "No collections yet")}
              note={t("Produk akan muncul di sini sebaik sahaja ditambah di admin.", "Products appear here as soon as they are added in the admin.")}
              cta={{ href: "/shop", label: t("Buka kedai", "Open the shop") }} />
          </div>
        )}
      </div>
    </main>
  );
}

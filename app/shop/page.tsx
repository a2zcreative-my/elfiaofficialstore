"use client";

/**
 * Product listing — /shop (v1.4.0).
 *
 * The CEO's third screen: a count, a filter and a sort above a two-column
 * grid. Query params keep the site fully static and make every view of the
 * shop a link she can send: /shop?c=printed, /shop?q=rose, /shop?sort=price_asc.
 *
 * Filtering happens in the browser over the one /api/v1/products response —
 * ten to a few hundred products is nothing to filter client-side, and it keeps
 * the Worker out of a job it does not need to do.
 */
import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import {
  collectionsOf, SORTS, inGroup, isSoldOut, shadesOf, sortProducts,
  type Product, type SortKey,
} from "@/lib/config";
import { matchesSearch, matchesShade } from "@/lib/search";

import { useLang } from "./../lang";
import { CardSkeleton, EmptyState, Icon, PageSkeleton, ProductCard, Skel, useDataRefresh } from "./../ui";

function ShopInner() {
  const { t } = useLang();
  const params = useSearchParams();
  const router = useRouter();
  const group = params.get("c");
  const q = (params.get("q") ?? "").trim();
  const sort = (params.get("sort") ?? "featured") as SortKey;

  const [products, setProducts] = useState<Product[] | null>(null);
  const [sheet, setSheet] = useState<null | "filter" | "sort">(null);
  const [inStockOnly, setInStock] = useState(false);

  /* v1.16.0 — `refresh` in the deps is the whole change: the same fetch,
     re-run when the customer comes back to the tab or 90s of reading has
     passed, so a discount started in the portal reaches a page already
     open. */
  const refresh = useDataRefresh();
  useEffect(() => {
    void fetch("/api/v1/products")
      .then((r) => r.json())
      /* v1.65.0 — add-ons are offered beside an order, not among the shades. */
      .then((j: { products: Product[] }) => setProducts(shadesOf(j.products)))
      .catch(() => setProducts([]));
  }, [refresh]);

  /** Change one query param and keep the rest. */
  const go = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k); else next.set(k, v);
    }
    const s = next.toString();
    router.replace(s ? `/shop?${s}` : "/shop", { scroll: false });
    setSheet(null);
  };

  const shown = useMemo(() => {
    let list = inGroup(products ?? [], group);
    if (q) list = list.filter((p) => matchesSearch(p, q));
    if (inStockOnly) list = list.filter((p) => !isSoldOut(p));
    return sortProducts(list, sort);
  }, [products, group, q, sort, inStockOnly]);

  /* v1.10.0 — the shelves are the portal's collections, derived from what
     the catalogue actually holds. */
  const groups = collectionsOf(products ?? []);
  const groupLabel = groups.find((g) => g.key === group)?.label;
  const sortLabel = t(SORTS.find((s) => s.key === sort)?.label ?? { ms: "Pilihan", en: "Featured" });
  const counts = (key: string | null) => inGroup(products ?? [], key).length;

  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-shop">
        {/* title row */}
        <div className="flex items-center gap-3">
          <Link href="/" aria-label={t("Kembali ke Utama", "Back to home")}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-elfia-ink hover:bg-elfia-veil lg:hidden">
            <Icon name="back" size={19} />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold text-elfia-ink sm:text-2xl">
              {q ? `“${q}”` : (groupLabel ?? t("Semua", "All shades"))}
            </h1>
            {/* v1.44.0 — skeleton until the first fetch lands: the count is
                a small block, not a word, until the products are in. */}
            {products === null
              ? <Skel className="mt-1 h-3 w-28" />
              : <p className="text-xs text-elfia-muted">{t(`${shown.length} produk ditemui`, `${shown.length} product${shown.length === 1 ? "" : "s"} found`)}</p>}
          </div>
          {/* v1.65.0 — for the customer who already knows her shades. */}
          <Link href="/quick" className="ml-auto inline-flex h-10 shrink-0 items-center gap-1.5 border border-elfia-deep px-3.5 text-[13px] font-semibold text-elfia-deep transition-colors hover:bg-elfia-deep hover:text-white">
            <Icon name="spark" size={15} className="max-[374px]:hidden" /> {t("Pesanan pantas", "Quick order")}
          </Link>
        </div>

        {/* collection chips — the same groups as /categories, one tap away */}
        <div className="rail -mx-4 mt-4 px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" onClick={() => go({ c: null })}
            className={`rail-item h-9 px-4 text-[13px] font-medium transition-colors ${
              !group ? "bg-elfia-deep text-white" : "bg-white text-elfia-body ring-1 ring-elfia-line hover:ring-elfia-rose"}`}>
            {t("Semua", "All")} <span className="ml-1 text-[11px] opacity-70">{counts(null)}</span>
          </button>
          {groups.map((g) => {
            const n = counts(g.key);
            if (products !== null && n === 0) return null;   // never offer an empty shelf
            return (
              <button key={g.key} type="button" onClick={() => go({ c: g.key })}
                className={`rail-item h-9 px-4 text-[13px] font-medium transition-colors ${
                  group === g.key ? "bg-elfia-deep text-white" : "bg-white text-elfia-body ring-1 ring-elfia-line hover:ring-elfia-rose"}`}>
                {g.label} <span className="ml-1 text-[11px] opacity-70">{n}</span>
              </button>
            );
          })}
        </div>

        {/* filter + sort */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setSheet(sheet === "filter" ? null : "filter")}
            className={`inline-flex h-9 items-center gap-1.5 px-3.5 text-[13px] font-medium ring-1 transition-colors ${
              inStockOnly ? "bg-elfia-veil text-elfia-deep ring-elfia-rose" : "bg-white text-elfia-body ring-elfia-line"}`}>
            <Icon name="filter" size={15} /> {t("Tapis", "Filter")}{inStockOnly ? " · 1" : ""}
          </button>
          <button type="button" onClick={() => setSheet(sheet === "sort" ? null : "sort")}
            className="inline-flex h-9 items-center gap-1.5 bg-white px-3.5 text-[13px] font-medium text-elfia-body ring-1 ring-elfia-line">
            <Icon name="sort" size={15} /> {sortLabel}
          </button>
          {(q || group || inStockOnly) && (
            <button type="button" onClick={() => { setInStock(false); go({ c: null, q: null }); }}
              className="ml-auto text-[13px] font-medium text-elfia-deep underline-offset-2 hover:underline">
              {t("Set semula", "Clear")}
            </button>
          )}
        </div>

        {sheet === "sort" && (
          <div className="mt-2 overflow-hidden rounded-2xl border border-elfia-line bg-white">
            {SORTS.map((s) => (
              <button key={s.key} type="button" onClick={() => go({ sort: s.key === "featured" ? null : s.key })}
                className={`flex w-full items-center justify-between px-4 py-3 text-left text-sm ${
                  sort === s.key ? "font-semibold text-elfia-deep" : "text-elfia-body hover:bg-elfia-cream"}`}>
                {t(s.label)}
                {sort === s.key && <Icon name="check" size={16} strokeWidth={2.2} />}
              </button>
            ))}
          </div>
        )}

        {sheet === "filter" && (
          <div className="mt-2 rounded-2xl border border-elfia-line bg-white p-4">
            <label className="flex items-center gap-2.5">
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStock(e.target.checked)}
                className="h-4 w-4 rounded border-elfia-line accent-elfia-deep" />
              <span className="text-sm text-elfia-body">{t("Sembunyikan warna yang habis dijual", "Hide sold-out shades")}</span>
            </label>
            <button type="button" onClick={() => setSheet(null)}
              className="mt-4 h-10 w-full bg-elfia-deep text-sm font-semibold text-white hover:bg-elfia-deeper">
              {t(`Tunjukkan ${shown.length} produk`, `Show ${shown.length} product${shown.length === 1 ? "" : "s"}`)}
            </button>
          </div>
        )}

        {/* the grid */}
        <div className="mt-6 grid grid-cols-2 gap-x-2 gap-y-7 sm:gap-x-3.5 sm:gap-y-9 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" data-testid="product-grid">
          {products === null ? <CardSkeleton n={6} /> : shown.map((p) => <ProductCard key={p.id} p={p} />)}
        </div>

        {products !== null && shown.length === 0 && (
          <div className="mt-8">
            <EmptyState icon="search"
              title={q ? t(`Tiada padanan untuk “${q}”`, `Nothing matches “${q}”`) : t("Koleksi ini masih kosong", "Nothing in this collection yet")}
              note={q ? t("Cuba nama warna, contohnya biru atau pink.", "Try a colour, such as pink or blue.")
                : t("Jenguk semula selepas live akan datang — warna baharu tiba di sini dahulu.", "Check back after the next live — new shades land here first.")}
              cta={{ href: "/shop", label: t("Lihat semua", "See everything") }} />
          </div>
        )}

        {/* a quiet hint that search matched an SKU, not a name */}
        {q && shown.length > 0 && shown.every((p) => !matchesShade(p, q)) && (
          <p className="mt-4 text-center text-xs text-elfia-muted">{t("Dipadankan dengan kod atau keterangan produk.", "Matched on product code or description.")}</p>
        )}
      </div>
    </main>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<PageSkeleton width="max-w-shop" />}>
      <ShopInner />
    </Suspense>
  );
}

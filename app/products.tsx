"use client";

/** v1.67.0 — the product list, for every page that shows products.

    Each page used to ask for it by itself, after its own code had arrived, and
    drew its skeleton again each time a customer moved from one page to the
    next. Now the first page asks while it is still being read (EARLY_PRODUCTS,
    in app/layout.tsx), and the list is kept: the next page opens with it, and
    asks again behind it, so a price changed in the portal still arrives. */
import { useEffect, useState } from "react";

import type { PortalSlide, Product } from "@/lib/config";

import { useDataRefresh } from "./ui";

export interface ProductList { products: Product[]; slides?: PortalSlide[] }
type EarlyWindow = Window & { elfiaProducts?: Promise<ProductList> };

let kept: ProductList | null = null;
let asking: Promise<ProductList> | null = null;

const ask = (): Promise<ProductList> => {
  asking ??= (async () => {
    const w = window as EarlyWindow, early = w.elfiaProducts;
    delete w.elfiaProducts;   // used once: a later refresh asks again
    const fresh = async () => {
      const r = await fetch("/api/v1/products");
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as ProductList;
    };
    const list = await (early?.catch(fresh) ?? fresh());
    if (!Array.isArray(list.products)) throw new Error("no list");
    return (kept = list);
  })().finally(() => { asking = null; });
  return asking;
};

/** Null until the first answer. If a later one fails, the last list stays up;
    if the very first fails, the list is empty. Asked again when the customer
    comes back to the tab, or has read for 90 seconds (v1.16.0). */
export function useProductList(): ProductList | null {
  const [list, setList] = useState<ProductList | null>(kept);
  const refresh = useDataRefresh();
  useEffect(() => {
    let live = true;
    void ask().then((l) => { if (live) setList(l); }, () => { if (live) setList((had) => had ?? { products: [] }); });
    return () => { live = false; };
  }, [refresh]);
  return list;
}

export const useProducts = (): Product[] | null => useProductList()?.products ?? null;

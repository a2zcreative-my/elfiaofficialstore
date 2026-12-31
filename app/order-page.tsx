"use client";

/**
 * The order page — /quick and /cart (v1.65.0).
 *
 * The owner showed an ordering page where the whole menu is on one screen and
 * a tap puts a dish in the box, and asked for ELFIA's order to work like it,
 * in ELFIA's own look. This is that page: every shade as the catalogue's
 * circle, a tap to add it, the ELFIA box filling at the foot of the screen,
 * and "View order" to check it and go to checkout.
 *
 * It is for the customer who already knows what she wants: someone who
 * watched a live, or is back for a second colour. /shop is still the place to
 * browse; every name here opens the same product page.
 *
 * A phone gets the box as a bar above the tabs and the order as a sheet. A
 * desktop has room for the order to stand beside the shades, so it does.
 *
 * v1.65.0, the same day — the owner drew the order panel and the sheet as
 * they should look: the panel torn along its top like the receipt, the
 * free-delivery line across it, each add-on a photo with its price on it,
 * and the subtotal with "Checkout" held at the foot.
 *
 * The cart is this same page: the owner pressed Cart and asked why it did not
 * look like Quick order. There is one place where an order is looked at and
 * changed, so /cart and /quick both show it, and every link to either works.
 * On a phone, /cart opens with the order already up.
 *
 * Nothing here decides a price. The cart holds ids and quantities; the
 * numbers shown are the live list's, and the Worker prices the order again
 * when it is placed.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import {
  FEATURED_KEY, addOnsOf, collectionsOf, comparePrice, fmtRM, readCart, shadesOf, sortProducts,
  type Product, type StoreConfig,
} from "@/lib/config";

import { useStoreConfig } from "./chrome";
import { useLang } from "./lang";
import {
  AddOns, ArrowRight, FreeDelivery, OrderBox, OrderLines, OrderLinesSkeleton, PlusIcon, RemoveAll, Sheet, Tile, orderOf, pieceWord, useCart,
  type Order,
} from "./order-kit";
import { BuyingFacts, Skel, useDataRefresh } from "./ui";

const GRID = "grid grid-cols-3 gap-x-3 gap-y-6 sm:grid-cols-4 sm:gap-x-5 md:grid-cols-5 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7";

/** True when every shade on a shelf costs the same, and was reduced from the
    same price (or none was). Then the price is said once, in the shelf's
    heading, and the shades under it are only their names. */
const onePrice = (items: Product[]): boolean =>
  items.every((p) => p.price_cents === items[0]!.price_cents && comparePrice(p) === comparePrice(items[0]!));

/** What a shelf says beside its name: its one price, or where prices start. */
function PriceNote({ items }: { items: Product[] }) {
  const { t } = useLang();
  const first = items[0]!;
  const was = comparePrice(first);
  return (
    <p className="shrink-0 text-sm text-elfia-body">
      {onePrice(items) ? (
        <>{t(<><span className="font-semibold text-elfia-deep">{fmtRM(first.price_cents)}</span>/helai</>, <><span className="font-semibold text-elfia-deep">{fmtRM(first.price_cents)}</span> each</>)}{was && <s className="ml-1.5 text-elfia-muted">{fmtRM(was)}</s>}</>
      ) : t(`Dari ${fmtRM(Math.min(...items.map((p) => p.price_cents)))}`, `From ${fmtRM(Math.min(...items.map((p) => p.price_cents)))}`)}
    </p>
  );
}

/** The order itself: its lines and the add-ons. The same in the phone's sheet
    and in the desktop's side panel; `pad` is the side padding of whichever
    holds it, so the add-ons' band can run from edge to edge. */
function OrderBody({ order, products, loading, onKeepAdding, pad, band }: {
  order: Order; products: Product[];
  /** The prices are still on their way. */
  loading: boolean; onKeepAdding?: () => void; pad: string;
  /** What the add-ons stand on. */
  band: string;
}) {
  const { t } = useLang();
  const { lines } = useCart();
  if (loading && lines.length > 0) return <div className={pad}><OrderLinesSkeleton n={lines.length} /></div>;
  if (order.rows.length === 0) {
    return (
      <p className={`${pad} py-8 text-center text-sm text-elfia-muted`}>
        {t("Belum ada pilihan. Tekan warna untuk tambah.", "Nothing picked yet. Tap a shade to add it.")}
      </p>
    );
  }
  return (
    <>
      <div className={pad}>
        <OrderLines rows={order.rows} />
        <div className="flex items-center justify-between gap-4 border-t border-elfia-line pt-1 pb-1">
          {onKeepAdding
            ? <button type="button" onClick={onKeepAdding} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-elfia-ink">{t("Tambah lagi", "Keep adding")} <PlusIcon /></button>
            : <span />}
          <RemoveAll />
        </div>
      </div>
      {/* In the sheet the shades are out of sight, so where the shop has no
          add-ons yet it suggests some. Beside the shelves that says nothing new. */}
      <AddOns products={products} lines={lines} toFree={order.toFree} suggest={Boolean(onKeepAdding)} className={`border-t border-elfia-line ${band} ${pad} pt-5 pb-5`} />
    </>
  );
}

/** The foot of the order: what it comes to so far, and the way on. It stays
    in view while the order scrolls above it. */
function OrderFoot({ order, config, strip = false, pad }: {
  order: Order; config: StoreConfig | null; strip?: boolean; pad: string;
}) {
  const { t } = useLang();
  if (order.rows.length === 0) return null;
  return (
    <div className="border-t border-elfia-line bg-white">
      {strip && <FreeDelivery order={order} config={config} priced strip />}
      <div className={`flex items-center justify-between gap-4 ${pad} py-3`}>
        <div className="min-w-0">
          <p className="text-xs text-elfia-muted">{t(`Jumlah kecil (${pieceWord(order.pieces, t)})`, `Subtotal (${pieceWord(order.pieces, t)})`)}</p>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-xl font-bold text-elfia-ink tabular-nums">{fmtRM(order.subtotal)}</span>
            {order.shipping !== null && (
              <span className={`text-xs ${order.shipping === 0 ? "font-medium text-emerald-700" : "text-elfia-muted"}`}>
                {order.shipping === 0 ? t("Penghantaran percuma", "Free delivery") : t(`+ ${fmtRM(order.shipping)} penghantaran`, `+ ${fmtRM(order.shipping)} delivery`)}
              </span>
            )}
          </p>
        </div>
        <Link href="/checkout" className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-elfia-deep px-5 text-[15px] font-semibold text-white transition-colors hover:bg-elfia-deeper">
          {t("Teruskan", "Checkout")} <ArrowRight />
        </Link>
      </div>
    </div>
  );
}

/** The phone's order bar: the box, what is in it, and the way to the order.
    It reports its own height, so the page ends above it and the floating
    buttons ride over it (globals.css, --elfia-buybar). */
function OrderBar({ order, config, onOpen }: {
  order: Order; config: StoreConfig | null; onOpen: () => void;
}) {
  const { t } = useLang();
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = ref.current, root = document.documentElement.style;
    if (!el) return;
    const tell = () => root.setProperty("--elfia-buybar", `${el.offsetHeight}px`);
    tell();
    const seen = new ResizeObserver(tell);
    seen.observe(el);
    return () => { seen.disconnect(); root.removeProperty("--elfia-buybar"); };
  }, []);
  const offer = config !== null && config.free_above_cents > 0;
  return (
    <div ref={ref} className="above-tabbar fixed inset-x-0 z-30 border-t border-elfia-line bg-white lg:hidden">
      {offer && (
        <p className="bg-elfia-veil px-4 py-1.5 text-center text-xs text-elfia-body">
          {order.pieces === 0 ? t(`Penghantaran percuma dari ${fmtRM(config.free_above_cents)}`, `Free delivery from ${fmtRM(config.free_above_cents)}`)
            : order.toFree === 0 ? <span className="font-semibold text-emerald-700">{t("Penghantaran kami tanggung", "Delivery is on us")}</span>
            : t(<>Tambah <span className="font-bold text-elfia-deep">{fmtRM(order.toFree)}</span> lagi untuk penghantaran percuma</>,
              <>Add <span className="font-bold text-elfia-deep">{fmtRM(order.toFree)}</span> more for free delivery</>)}
        </p>
      )}
      <div className="flex items-center gap-3.5 px-4 py-2.5">
        <OrderBox pieces={order.pieces} />
        <div className="min-w-0 flex-1" aria-live="polite">
          {order.pieces === 0 ? (
            <p className="text-sm text-elfia-muted">{t("Belum ada pilihan", "Nothing picked yet")}</p>
          ) : (
            <>
              <p className="text-xs text-elfia-muted">{pieceWord(order.pieces, t)}</p>
              <p className="display text-[1.65rem] leading-none text-elfia-ink tabular-nums">{fmtRM(order.subtotal)}</p>
            </>
          )}
        </div>
        {order.pieces > 0 && (
          <button type="button" onClick={onOpen}
            className="inline-flex h-12 shrink-0 items-center bg-elfia-deep px-5 text-sm font-semibold text-white hover:bg-elfia-deeper">
            {t("Lihat troli", "View order")}
          </button>
        )}
      </div>
    </div>
  );
}

/** `showOrder`: on a phone, start with the order open (/cart). */
export default function OrderPage({ showOrder = false }: { showOrder?: boolean }) {
  const { t } = useLang();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [open, setOpen] = useState(false);

  /* The same fetch every page makes, re-run when the customer comes back to
     the tab or 90s of reading has passed, so a price changed in the portal
     reaches a page that is already open. */
  const refresh = useDataRefresh();
  useEffect(() => {
    void fetch("/api/v1/products")
      .then((r) => r.json())
      .then((j: { products: Product[] }) => setProducts(j.products))
      .catch(() => setProducts([]));
  }, [refresh]);

  const config = useStoreConfig();
  const { lines } = useCart();
  const all = products ?? [];
  const order = orderOf(lines, all, config);
  const qtyOf = (id: number) => lines.find((l) => l.id === id)?.qty ?? 0;

  /* The shelves are the portal's collections, a shade nobody can buy last on
     each. ELFIA Exclusive is a pick from those same shades, so it is left out
     here: on this page every shade is listed once. */
  const shades = shadesOf(all);
  const shelves = collectionsOf(shades).filter((g) => g.key !== FEATURED_KEY)
    .map((g) => ({ g, items: sortProducts(shades.filter(g.match), "featured") }))
    .filter((s) => s.items.length > 0);
  const extras = addOnsOf(all);

  const loading = products === null;
  const close = useCallback(() => setOpen(false), []);
  /* The width where the order moves into its own column (lg, below). */
  useEffect(() => {
    if (showOrder && readCart().length > 0 && !window.matchMedia("(min-width: 1024px)").matches) setOpen(true);
  }, [showOrder]);
  /* An order emptied from inside the sheet has nothing left to show. */
  useEffect(() => { if (open && order.pieces === 0 && products !== null) setOpen(false); }, [open, order.pieces, products]);

  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8 lg:px-10">
      <div className="mx-auto w-full max-w-shop lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-12">
        <div>
          <p className="text-[11px] font-medium tracking-[0.14em] text-elfia-body uppercase">
            {t("Tekan warna untuk tambah, tekan nama untuk lihat butiran", "Tap a shade to add, tap its name to read details")}
          </p>
          <h1 className="mt-1.5 text-elfia-ink">{t("Pesanan pantas", "Quick order")}</h1>

          {/* Skeleton until the first fetch lands, on the same grid and in the
              same shape as the shades, so nothing moves when they arrive. */}
          {products === null && (
            <div className="mt-8" aria-busy="true">
              <Skel className="h-7 w-32" />
              <div className={`mt-5 ${GRID}`}>
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <Skel className="aspect-square w-full rounded-full" />
                    <Skel className="mt-2.5 h-4 w-3/4" />
                    <Skel className="mt-1.5 h-3 w-1/2" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {shelves.map(({ g, items }) => (
            <section key={g.key} className="mt-8" aria-label={g.label}>
              <div className="flex items-baseline justify-between gap-3 border-b border-elfia-line pb-2">
                <h2 className="text-elfia-ink">{g.label}</h2>
                <PriceNote items={items} />
              </div>
              <div className={`mt-5 ${GRID}`}>
                {items.map((p) => <Tile key={p.id} p={p} qty={qtyOf(p.id)} price={!onePrice(items)} />)}
              </div>
            </section>
          ))}

          {/* The add-ons have a shelf of their own, set apart from the shades. */}
          {extras.length > 0 && (
            <section className="mt-10 bg-elfia-veil px-4 pt-5 pb-6 sm:px-6" aria-label={t("Tambahan", "Add-ons")}>
              <div className="flex items-baseline justify-between gap-3 border-b border-elfia-line pb-2">
                <h2 className="text-elfia-ink">{t("Tambah sedikit lagi", "Add a little extra")}</h2>
                <p className="shrink-0 text-sm text-elfia-body">{t("Bungkusan sama", "Same parcel")}</p>
              </div>
              <div className={`mt-5 ${GRID}`}>
                {extras.map((p) => <Tile key={p.id} p={p} qty={qtyOf(p.id)} ground="veil" />)}
              </div>
            </section>
          )}

          {products !== null && shelves.length === 0 && extras.length === 0 && (
            <p className="mt-10 text-sm text-elfia-muted">
              {t("Belum ada apa-apa untuk dipesan sekarang. Warna baharu akan muncul di sini dahulu, jadi sila jenguk lagi nanti.",
                "Nothing to order just now. New shades land here first, so please look in again soon.")}
            </p>
          )}
          {!loading && <BuyingFacts config={config} className="mt-12" />}
        </div>

        {/* ---- desktop: the order stands beside the shades ---- */}
        {/* It ends above the chat button, which would otherwise sit on Checkout. */}
        <aside className="receipt-wrap hidden lg:sticky lg:top-32 lg:block" aria-label={t("Pesanan anda", "Your order")}>
          <div className="receipt receipt-top flex max-h-[calc(100dvh-16.5rem)] flex-col">
            <div className="flex shrink-0 items-center gap-3.5 px-6 pt-7 pb-4">
              <OrderBox pieces={order.pieces} />
              <div className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <span className="display text-[1.75rem] leading-none text-elfia-ink">{t("Pesanan anda", "Your order")}</span>
                {loading ? <Skel className="h-3.5 w-14" />
                  : <span className="text-sm text-elfia-muted">· {order.pieces === 0 ? t("belum ada pilihan", "nothing picked yet") : pieceWord(order.pieces, t)}</span>}
              </div>
            </div>
            <FreeDelivery order={order} config={config} priced={products !== null} strip className="shrink-0" />
            <div data-lines className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <OrderBody order={order} products={all} loading={loading} pad="px-6" band="bg-white" />
            </div>
            <div className="shrink-0"><OrderFoot order={order} config={config} pad="px-6" /></div>
          </div>
        </aside>
      </div>

      {/* ---- phone: the box above the tabs, the order in a sheet ---- */}
      <OrderBar order={order} config={config} onOpen={() => setOpen(true)} />
      <Sheet open={open} onClose={close} title={t("Pesanan anda", "Your order")} note={loading ? undefined : pieceWord(order.pieces, t)}
        footer={<OrderFoot order={order} config={config} strip pad="px-5" />}>
        <OrderBody order={order} products={all} loading={loading} onKeepAdding={close} pad="px-5" band="bg-elfia-cream" />
      </Sheet>
    </main>
  );
}

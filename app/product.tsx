"use client";

/** Product detail — /p/shawl-ash-blue, and /p?id=N for a product too new to
 *  have an address yet (v1.67.0, lib/known.ts).
 *
 *  v0.6.0: sold out is no longer a dead end — it collects a name and a
 *  WhatsApp number so the shop can message the customer on restock.
 *  v1.4.0: blush layout, the wishlist heart, and — on a phone — a sticky
 *  buy bar so "Add to cart" is reachable without scrolling back up. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  addToCart, btnClass, btnGhost, comparePrice, countedStock, fmtRM, imageUrl, inputClass, isSoldOut, labelClass, lowStock,
  cartCount, CART_EVENT, collectionLabel, maxQty, readCart, shadesOf, splitName, STORE, type Product,
} from "@/lib/config";
import { aboutOf } from "@/lib/about";
import { fabricOf } from "@/lib/fabric";
import { productPath, type Known } from "@/lib/known";

import { useStoreConfig } from "./chrome";
import { useLang } from "./lang";
import { useProducts } from "./products";
import { BuyingFacts, CardSkeleton, CloseUp, FlashPill, Icon, Photo, ProductCard, SectionHeader, Skel, SkelText, Spotlight, WishHeart } from "./ui";

const PHOTO_SIZES = "(min-width: 1100px) 560px, (min-width: 640px) 50vw, 100vw";

/** The share row: the phone's own share sheet where there is one, a
    WhatsApp hand-off and a copy button everywhere else. */
function ShareProduct({ product }: { product: Product }) {
  const { t } = useLang();
  const [copied, setCopied] = useState(false);
  /* v1.24.0 — the PUBLIC address (a wrangler route hands /share/* to the
     engine): the link a customer copies or shares carries no /api/ in it,
     per the CEO. The old /api/v1/share/... address still answers, so links
     already shared keep working. */
  const url = `${STORE.url}/share/${product.id}`;
  const text = `${splitName(product.name).shade} — ${fmtRM(product.price_cents)}`;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-elfia-line pt-5">
      <span className="text-xs font-medium text-elfia-muted">{t("Kongsi warna ini", "Share this shade")}</span>
      <button type="button" className={btnGhost}
        onClick={() => {
          /* navigator.share only exists on a phone and only over https; the
             copy button below is always there, so this never traps anyone. */
          const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
          if (nav.share) { void nav.share({ title: product.name, text, url }).catch(() => {}); return; }
          void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
        }}>
        {t("Kongsi", "Share")}
      </button>
      <a className={btnGhost} target="_blank" rel="noopener noreferrer"
        href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}>
        WhatsApp
      </a>
      <button type="button" className="text-xs text-elfia-muted underline hover:text-elfia-deep"
        onClick={() => void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>
        {copied ? t("Pautan disalin", "Link copied") : t("Salin pautan", "Copy link")}
      </button>
    </div>
  );
}

function NotifyMe({ product }: { product: Product }) {
  const { t } = useLang();
  const [form, setForm] = useState({ name: "", phone: "", website: "" });
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    setState("sending"); setError("");
    try {
      const r = await fetch("/api/v1/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: product.id, ...form }),
      });
      if (!r.ok) {
        const j = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
        setError(j?.error?.message ?? t("Tidak dapat disimpan. Sila cuba lagi.", "Could not save that — please try again."));
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      setError(t("Masalah rangkaian. Sila cuba lagi.", "Network problem — please try again."));
      setState("idle");
    }
  };

  if (state === "done") {
    return (
      <div className="mt-6 rounded-2xl border border-elfia-rose/30 bg-elfia-veil p-4">
        <p className="text-sm font-semibold text-elfia-deep">{t("Anda sudah dalam senarai.", "You're on the list.")}</p>
        <p className="mt-1 text-sm text-elfia-body">
          {t(`Kami akan WhatsApp anda sebaik sahaja ${splitName(product.name).shade} ada stok semula.`,
            `We'll WhatsApp you the moment ${splitName(product.name).shade} is back in stock.`)}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-elfia-line bg-white p-4">
      <p className="text-sm font-semibold text-elfia-ink">{t("Beritahu saya bila ada semula", "Tell me when it's back")}</p>
      <p className="mt-0.5 text-xs text-elfia-muted">
        {t("Kami akan WhatsApp anda bila warna ini ada stok semula. Itu sahaja, tiada mesej lain.",
          "We message you on WhatsApp when this shade is restocked. Nothing else, ever.")}
      </p>
      <input type="text" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
        className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>{t("Nama anda", "Your name")}</span>
          <input className={inputClass} value={form.name} maxLength={120} required
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </label>
        <label className="block">
          <span className={labelClass}>{t("Nombor WhatsApp", "WhatsApp number")}</span>
          <input className={inputClass} value={form.phone} maxLength={40} required inputMode="tel" placeholder="012 345 6789"
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        </label>
      </div>
      <button type="submit" className={`${btnClass} mt-3 w-full sm:w-auto`} disabled={state === "sending"}>
        {state === "sending" ? t("Menyimpan…", "Saving…") : t("Beritahu saya", "Notify me")}
      </button>
      {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </form>
  );
}

/** v1.51.0 — what a customer needs the moment something is in the cart: that it
    worked, how far free delivery is (from the live prices and settings, the
    same sum the cart does), and the way to pay. */
function InCart({ products }: { products: Product[] }) {
  const { t } = useLang();
  const config = useStoreConfig();
  const [count, setCount] = useState(cartCount);
  useEffect(() => {
    const sync = () => setCount(cartCount());
    window.addEventListener(CART_EVENT, sync);
    return () => window.removeEventListener(CART_EVENT, sync);
  }, []);
  const total = readCart().reduce((n, l) => n + l.qty * (products.find((p) => p.id === l.id)?.price_cents ?? 0), 0);
  const left = config && total > 0 ? config.free_above_cents - total : null;
  return (
    <div className="mt-5 bg-elfia-mauve/45 p-4" role="status">
      <p className="flex items-center gap-2 font-semibold text-elfia-ink">
        <Icon name="check" size={18} strokeWidth={2.2} /> {t(`Dalam troli anda: ${count} barang`, `In your cart: ${count} item${count === 1 ? "" : "s"}`)}
      </p>
      {left !== null && (
        <p className="mt-1 text-[15px] text-elfia-body">
          {left > 0
            ? t(`Tambah ${fmtRM(left)} lagi untuk penghantaran percuma.`, `Add ${fmtRM(left)} more for free delivery.`)
            : t("Penghantaran anda percuma.", "Your delivery is free.")}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        <Link href="/cart" className={btnClass}>{t("Pergi ke troli", "Go to cart")}</Link>
        <Link href="/shop" className={btnGhost}>{t("Sambung membeli", "Keep shopping")}</Link>
      </div>
    </div>
  );
}

/** v1.51.0 — the page is one static file, so a search engine that runs the
    page gets this product's own title, description, price and stock here. */
function useProductMeta(p: Product | null | "missing") {
  const { t } = useLang();
  useEffect(() => {
    if (!p || p === "missing") return;
    const { shade } = splitName(p.name);
    document.title = `${shade} ${collectionLabel(p)}, ${fmtRM(p.price_cents)} | ELFIA`;
    const about = t(aboutOf(p.description) ?? { ms: `${shade} daripada ELFIA, dihantar ke seluruh Malaysia.`, en: `${shade} from ELFIA, delivered across Malaysia.` });
    document.querySelector('meta[name="description"]')?.setAttribute("content", about);
    const tag = document.createElement("script");
    tag.type = "application/ld+json";
    tag.textContent = JSON.stringify({
      "@context": "https://schema.org", "@type": "Product", name: `${shade} ${collectionLabel(p)}`,
      description: about, sku: p.sku ?? undefined, brand: { "@type": "Brand", name: "ELFIA" },
      image: p.image_key ? new URL(imageUrl(p.image_key), STORE.url).href : undefined,
      offers: { "@type": "Offer", url: `${STORE.url}${productPath(p.id)}`, priceCurrency: "MYR", price: (p.price_cents / 100).toFixed(2),
        availability: `https://schema.org/${isSoldOut(p) ? "OutOfStock" : "InStock"}` },
    });
    document.head.append(tag);
    return () => tag.remove();
  }, [p, t]);
}

/** v1.44.0 — the product page's own shape while the product is on its way:
    the same <main>, max-w-6xl column and two-column grid (sm:grid-cols-2),
    the 3:4 photo frame, SKU line, title, price, description, stock pill,
    quantity + Add to cart, and the "You may also like" rail as cards. Used
    both as the Suspense fallback and while the fetch runs, so the customer
    sees one shape from first paint to real page.

    v1.67.0 — what the site already knew when it was built (the name, the
    collection, the photo) is there from the first paint. Only what changes,
    the price and the stock, is still a block. */
export function ProductSkeleton({ known }: { known?: Known }) {
  const { t } = useLang();
  const shade = known && splitName(known.name).shade;
  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl">
        <div className="mb-3 flex items-center gap-1.5">
          <Skel className="h-3 w-12" />
          <span className="text-xs text-elfia-line">/</span>
          {shade ? <span className="truncate text-xs text-elfia-body">{shade}</span> : <Skel className="h-3 w-28" />}
        </div>
        <div className="grid gap-6 sm:grid-cols-2 sm:gap-10 lg:gap-16">
          <div>
            {known?.image_key
              ? <Spotlight k={known.image_key} alt={t(`Model memakai ${shade}`, `Model wearing ${shade}`)} eager className="aspect-[4/5]" sizes={PHOTO_SIZES} />
              : <Skel className="aspect-[4/5]" />}
            <div className="mt-2 flex gap-2"><Skel className="h-20 w-16" /><Skel className="h-20 w-16" /></div>
          </div>
          <div className="sm:pt-2">
            {known ? (
              <>
                <p className="text-[15px] text-elfia-muted">{[collectionLabel(known as unknown as Product), known.sku].filter(Boolean).join(" · ")}</p>
                <h1 className="mt-1 !text-[clamp(2.5rem,5vw,4rem)] !leading-none text-elfia-ink">{shade}</h1>
              </>
            ) : (
              <>
                <Skel className="h-2.5 w-40" />
                <Skel className="mt-3 h-8 w-3/4" />
                <Skel className="mt-2 h-3.5 w-24" />
              </>
            )}
            <Skel className="mt-5 h-7 w-32" />
            <SkelText lines={3} className="mt-6" />
            <Skel className="mt-5 h-8 w-48 rounded-full" />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Skel className="h-12 w-32" />
              <Skel className="h-12 flex-1 sm:w-40 sm:flex-none" />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-elfia-line pt-5">
              <Skel className="h-3 w-24" />
              <Skel className="h-9 w-20" />
              <Skel className="h-9 w-24" />
            </div>
            <div className="mt-8 space-y-3 border-t border-elfia-line pt-5">
              <Skel className="h-3 w-2/3" /><Skel className="h-3 w-3/5" /><Skel className="h-3 w-1/2" />
            </div>
          </div>
        </div>
        <section className="mt-14">
          <div className="mb-3 flex items-end justify-between gap-3">
            <Skel className="h-5 w-40 sm:h-6" />
            <Skel className="h-3 w-14" />
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
            <CardSkeleton n={4} />
          </div>
        </section>
      </div>
    </main>
  );
}

export function ProductView({ id, known }: { id: number; known?: Known }) {
  const { t } = useLang();
  /* v1.67.0 — from the list every page shares, so opening a product from the
     shop shows it at once. Asked for by itself only when the list, which holds
     200, does not have it. */
  const list = useProducts();
  const listed = list?.find((x) => x.id === id) ?? null;
  const [alone, setAlone] = useState<Product | null | "missing">(null);
  useEffect(() => {
    if (list === null || listed) return;
    if (!id) { setAlone("missing"); return; }
    let live = true;
    void fetch(`/api/v1/products/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
      .then((j: { product: Product }) => { if (live) setAlone(j.product); })
      .catch(() => { if (live) setAlone("missing"); });
    return () => { live = false; };
  }, [id, list, listed]);
  const p = listed ?? alone;
  /* v1.65.0 — an add-on is never a "you may also like". Null while the list is
     on its way, so the rail draws card skeletons (v1.44.0). */
  const others = list && shadesOf(list);
  const [near, setNear] = useState(false);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const config = useStoreConfig();
  useProductMeta(p);
  /* The phone buy bar exists ONLY while the real Add-to-cart button is off
     screen, and only on a phone. Rendering both at once would put two
     "Add to cart" buttons in the page at the same time — confusing for a
     screen reader, and ambiguous for the end-to-end test that clicks it by
     name (scratch/store-e2e.mjs). */
  const buyRef = useRef<HTMLDivElement | null>(null);
  const [showBar, setShowBar] = useState(false);
  useEffect(() => {
    const el = buyRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const phone = () => window.matchMedia("(max-width: 639px)").matches;
    const io = new IntersectionObserver(([e]) => setShowBar(Boolean(e && !e.isIntersecting && phone())), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [p]);

  /* v1.51.0 — only a different product starts again at one. This sat in the
     fetch below, so every 90 seconds, and on every return to the tab, the
     quantity a customer had chosen went back to 1. */
  useEffect(() => { setAdded(false); setQty(1); setNear(false); }, [id]);

  /* The WhatsApp bubble sat on top of the buy bar's button. The bar says how
     tall it is and the floating buttons ride above it (globals.css). */
  const barUp = showBar && p !== null && p !== "missing" && !isSoldOut(p);
  useEffect(() => {
    if (!barUp) return;
    document.documentElement.style.setProperty("--elfia-buybar", "4.25rem");
    return () => { document.documentElement.style.removeProperty("--elfia-buybar"); };
  }, [barUp]);

  /* v1.44.0 — skeleton until the first fetch lands. */
  if (p === null) return <ProductSkeleton known={known} />;
  if (p === "missing") {
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-sm text-elfia-muted">{t("Produk ini sudah tiada.", "This product is no longer available.")}</p>
        <Link href="/shop" className={`${btnClass} mt-4`}>{t("Kembali ke kedai", "Back to the shop")}</Link>
      </main>
    );
  }

  const out = isSoldOut(p);
  const low = lowStock(p);
  /* The live piece count, shown whenever it is maintained (portal-synced
     products are). The CEO's ask: the shop must show the qty "as per
     inventory in my portal", not a vague "in stock". */
  const counted = countedStock(p);
  const was = comparePrice(p); // v1.7.0 — the portal's discount
  const { series, shade } = splitName(p.name);
  const fabric = fabricOf(p);
  const about = aboutOf(p.description);
  const add = () => {
    const have = readCart().find((l) => l.id === p.id)?.qty ?? 0;
    const n = Math.min(qty, maxQty(p) - have);   // never past what is on the shelf
    if (n > 0) addToCart(p.id, n);
    setAdded(true);
  };
  const also = (others ?? []).filter((o) => o.id !== p.id && collectionLabel(o) === collectionLabel(p) && !isSoldOut(o)).slice(0, 4);

  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-6xl">
        <nav className="mb-3 flex items-center gap-1.5 text-xs text-elfia-muted">
          <Link href="/shop" className="flex items-center gap-1 hover:text-elfia-deep">
            <Icon name="back" size={14} /> {t("Kedai", "Shop")}
          </Link>
          <span className="text-elfia-line">/</span>
          <span className="truncate text-elfia-body">{shade}</span>
        </nav>

        <div className="grid gap-6 sm:grid-cols-2 sm:gap-10 lg:gap-16">
          {/* 4:5 — the shape the portal's photos are made in. */}
          <div className="self-start sm:sticky sm:top-32">
            <div className="relative">
            <Spotlight k={p.image_key} alt={t(`Model memakai ${shade}`, `Model wearing ${shade}`)} eager className="aspect-[4/5]" sizes={PHOTO_SIZES} />
            {near && p.image_key && <CloseUp k={p.image_key} alt={t(`Kain ${shade} dari dekat`, `The cloth of ${shade}, close up`)} className="absolute inset-0" />}
            <div className="absolute right-3.5 bottom-3.5"><WishHeart id={p.id} className="shadow-sm" /></div>
            {out && (
              <span className="absolute bottom-0 left-0 bg-white px-3 py-2 text-sm font-semibold text-elfia-body">
                {t("Habis dijual", "Sold out")}
              </span>
            )}
            </div>
            {/* v1.67.0 — worn, and the cloth up close. Both are the same
                photo: the portal keeps one a product. */}
            {p.image_key && (
              <div className="mt-2 flex gap-2" role="group" aria-label={t("Gambar", "Photos")}>
                {([[false, t("Dipakai", "Worn")], [true, t("Dari dekat", "Close up")]] as const).map(([close, label]) => (
                  <button key={label} type="button" aria-pressed={near === close} onClick={() => setNear(close)}
                    className={`w-16 text-center text-[11px] leading-tight ${near === close ? "font-semibold text-elfia-deep" : "text-elfia-muted hover:text-elfia-deep"}`}>
                    <span className={`relative mb-1 block aspect-[4/5] w-full overflow-hidden bg-elfia-blush ${near === close ? "ring-2 ring-elfia-deep" : "ring-1 ring-elfia-line"}`}>
                      {close ? <CloseUp k={p.image_key!} alt="" small className="absolute inset-0" />
                        : <Photo k={p.image_key!} alt="" sizes="64px" className="absolute inset-0 h-full w-full object-cover" />}
                    </span>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="sm:pt-2">
            <p className="text-[15px] text-elfia-muted">
              {[collectionLabel(p), p.sku].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-1 !text-[clamp(2.5rem,5vw,4rem)] !leading-none text-elfia-ink">{shade}</h1>
            {series && <p className="mt-1 text-sm text-elfia-muted">{series}</p>}
            {/* The test ids are how scratch/live-price-check.mjs reads THIS
                product's price rather than any of the prices in "You may also
                like" further down the page. */}
            {/* v1.41.0 — the flash pill sits ABOVE the price, on its own
                line: this is the page where the customer decides, and the
                clock is the reason to decide now. It removes itself when the
                countdown ends, leaving the ordinary Save badge below. */}
            <p className="mt-4 empty:mt-0"><FlashPill p={p} /></p>
            <p className="mt-2 text-2xl font-bold text-elfia-deep" data-testid="product-price">
              {fmtRM(p.price_cents)}
              {was && (
                <>
                  <s className="ml-2 text-base font-normal text-elfia-muted" data-testid="product-was">{fmtRM(was)}</s>
                  <span className="ml-2 inline-block bg-elfia-mauve px-2 py-1 align-middle text-xs font-semibold text-elfia-ink">
                    {t(`Jimat ${fmtRM(was - p.price_cents)}`, `Save ${fmtRM(was - p.price_cents)}`)}
                  </span>
                </>
              )}
            </p>

            {about && (
              <p className="mt-4 text-base leading-relaxed whitespace-pre-wrap text-elfia-body">{t(about)}</p>
            )}

            <p className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
              out ? "bg-elfia-blush text-elfia-body" : low ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${out ? "bg-elfia-muted" : low ? "bg-amber-500" : "bg-emerald-500"}`} />
              {out ? t("Habis dijual — daftar di bawah untuk tahu dahulu.", "Sold out — join the list below and we'll tell you first.")
                : low ? t(`Tinggal ${low} sahaja — pesan segera`, `Only ${low} left — order soon`)
                : counted ? t(`${counted} helai ada stok — sedia untuk dihantar`, `${counted} pieces available — ready to ship`)
                : t("Ada stok — sedia untuk dihantar", "In stock — ready to ship")}
            </p>

            {!out && (
              <div ref={buyRef} className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex h-14 items-center border border-elfia-line bg-white">
                  <button type="button" aria-label={t("Kurangkan kuantiti", "Decrease quantity")} className="h-12 w-12 text-lg text-elfia-body" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
                  <button type="button" aria-label={t("Tambah kuantiti", "Increase quantity")} className="h-12 w-12 text-lg text-elfia-body" onClick={() => setQty((q) => Math.min(maxQty(p), q + 1))}>+</button>
                </div>
                <button type="button" className={`${btnClass} !h-14 flex-1 !text-base`} onClick={add}>
                  {t("Tambah ke troli", "Add to cart")}
                </button>
              </div>
            )}

            {added && (
              <InCart products={others ?? [p]} />
            )}

            {out && <NotifyMe product={p} />}

            {fabric.length > 0 && (
              <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-elfia-line pt-6 text-[15px]">
                {fabric.map(([k, v]) => (
                  <div key={k.en} className="contents"><dt className="text-elfia-muted">{t(k)}</dt><dd className="font-medium text-elfia-ink">{t(v)}</dd></div>
                ))}
              </dl>
            )}

            <BuyingFacts config={config} className="mt-8 border-t border-elfia-line pt-6" />

            {/* v1.9.0 — the CEO: "thumbnail also should take the actual photo
                of based on the product that customer want to share on the
                WhatsApp or any social platform". The link shared is
                /share/<id> (v1.24.0: the public address — no /api/ in what a
                customer sees), which serves THIS product's photo, name and
                price as the preview tags and then forwards the person to
                this page. Sharing /p?id= directly would show the campaign
                shot for every product — one static page, one set of tags. */}
            <ShareProduct product={p} />

          </div>
        </div>

        {/* v1.44.0 — skeleton until the first fetch lands. */}
        {others === null ? (
          <section className="mt-14" aria-busy="true">
            <SectionHeader title={t("Anda mungkin suka", "You may also like")} href="/shop" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
              <CardSkeleton n={4} />
            </div>
          </section>
        ) : also.length > 0 && (
          <section className="mt-14">
            <SectionHeader title={t("Anda mungkin suka", "You may also like")} href="/shop" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
              {also.map((o) => <ProductCard key={o.id} p={o} compact buy={false} />)}
            </div>
          </section>
        )}
      </div>

      {/* phone: the buy bar, pinned just above the tab bar. Appears only once
          the real button has scrolled away — see the observer above. */}
      {!out && showBar && (
        <div className="animate-rise above-tabbar fixed inset-x-0 z-30 border-t border-elfia-line bg-white px-4 py-2.5 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-12 shrink-0 items-center border border-elfia-line">
              <button type="button" aria-label={t("Kurangkan kuantiti", "Decrease quantity")} className="h-12 w-10 text-lg text-elfia-body" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button type="button" aria-label={t("Tambah kuantiti", "Increase quantity")} className="h-12 w-10 text-lg text-elfia-body" onClick={() => setQty((q) => Math.min(maxQty(p), q + 1))}>+</button>
            </div>
            <button type="button" onClick={add}
              aria-label={t(`Tambah ${shade} ke troli, ${fmtRM(p.price_cents * qty)}`, `Add ${shade} to cart, ${fmtRM(p.price_cents * qty)}`)}
              className="h-12 flex-1 bg-elfia-deep text-sm font-semibold text-white active:bg-elfia-deeper">
              {t(`Tambah · ${fmtRM(p.price_cents * qty)}`, `Add · ${fmtRM(p.price_cents * qty)}`)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

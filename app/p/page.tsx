"use client";

/** Product detail — /p?id=N (query param keeps the site fully static).
 *
 *  v0.6.0: sold out is no longer a dead end — it collects a name and a
 *  WhatsApp number so the shop can message the customer on restock.
 *  v1.4.0: blush layout, the wishlist heart, and — on a phone — a sticky
 *  buy bar so "Add to cart" is reachable without scrolling back up. */
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

import {
  addToCart, btnClass, btnGhost, comparePrice, countedStock, fmtRM, imageUrl, inputClass, isSoldOut, labelClass, lowStock,
  maxQty, splitName, STORE, type Product,
} from "@/lib/config";

import { CardSkeleton, FlashPill, Icon, ProductCard, SectionHeader, Skel, SkelText, WishHeart, useDataRefresh } from "./../ui";

/** The share row: the phone's own share sheet where there is one, a
    WhatsApp hand-off and a copy button everywhere else. */
function ShareProduct({ product }: { product: Product }) {
  const [copied, setCopied] = useState(false);
  /* v1.24.0 — the PUBLIC address (a wrangler route hands /share/* to the
     engine): the link a customer copies or shares carries no /api/ in it,
     per the CEO. The old /api/v1/share/... address still answers, so links
     already shared keep working. */
  const url = `${STORE.url}/share/${product.id}`;
  const text = `${splitName(product.name).shade} — ${fmtRM(product.price_cents)}`;

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-elfia-line pt-5">
      <span className="text-xs font-medium text-elfia-muted">Share this shade</span>
      <button type="button" className={btnGhost}
        onClick={() => {
          /* navigator.share only exists on a phone and only over https; the
             copy button below is always there, so this never traps anyone. */
          const nav = navigator as Navigator & { share?: (d: ShareData) => Promise<void> };
          if (nav.share) { void nav.share({ title: product.name, text, url }).catch(() => {}); return; }
          void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
        }}>
        Share
      </button>
      <a className={btnGhost} target="_blank" rel="noopener noreferrer"
        href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}>
        WhatsApp
      </a>
      <button type="button" className="text-xs text-elfia-muted underline hover:text-elfia-deep"
        onClick={() => void navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); })}>
        {copied ? "Link copied" : "Copy link"}
      </button>
    </div>
  );
}

function NotifyMe({ product }: { product: Product }) {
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
        setError(j?.error?.message ?? "Could not save that — please try again.");
        setState("idle");
        return;
      }
      setState("done");
    } catch {
      setError("Network problem — please try again.");
      setState("idle");
    }
  };

  if (state === "done") {
    return (
      <div className="mt-6 rounded-2xl border border-elfia-rose/30 bg-elfia-veil p-4">
        <p className="text-sm font-semibold text-elfia-deep">You&apos;re on the list.</p>
        <p className="mt-1 text-sm text-elfia-body">
          We&apos;ll WhatsApp you the moment {splitName(product.name).shade} is back in stock.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-elfia-line bg-white p-4">
      <p className="text-sm font-semibold text-elfia-ink">Tell me when it&apos;s back</p>
      <p className="mt-0.5 text-xs text-elfia-muted">
        We message you on WhatsApp when this shade is restocked. Nothing else, ever.
      </p>
      <input type="text" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
        className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>Your name</span>
          <input className={inputClass} value={form.name} maxLength={120} required
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
        </label>
        <label className="block">
          <span className={labelClass}>WhatsApp number</span>
          <input className={inputClass} value={form.phone} maxLength={40} required inputMode="tel" placeholder="012 345 6789"
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
        </label>
      </div>
      <button type="submit" className={`${btnClass} mt-3 w-full sm:w-auto`} disabled={state === "sending"}>
        {state === "sending" ? "Saving…" : "Notify me"}
      </button>
      {error && <p className="mt-2 text-sm font-medium text-red-700">{error}</p>}
    </form>
  );
}

/** v1.44.0 — the product page's own shape while the product is on its way:
    the same <main>, max-w-5xl column and two-column grid (sm:grid-cols-2),
    the 3:4 photo frame, SKU line, title, price, description, stock pill,
    quantity + Add to cart, and the "You may also like" rail as cards. Used
    both as the Suspense fallback and while the fetch runs, so the customer
    sees one shape from first paint to real page. */
function ProductSkeleton() {
  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8" aria-busy="true">
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-3 flex items-center gap-1.5">
          <Skel className="h-3 w-12" />
          <span className="text-xs text-elfia-line">/</span>
          <Skel className="h-3 w-28" />
        </div>
        <div className="grid gap-7 sm:grid-cols-2 sm:gap-10">
          <Skel className="aspect-[3/4] rounded-3xl" />
          <div className="sm:pt-2">
            <Skel className="h-2.5 w-40" />
            <Skel className="mt-3 h-8 w-3/4" />
            <Skel className="mt-2 h-3.5 w-24" />
            <Skel className="mt-5 h-7 w-32" />
            <SkelText lines={3} className="mt-6" />
            <Skel className="mt-5 h-8 w-48 rounded-full" />
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Skel className="h-12 w-32 rounded-full" />
              <Skel className="h-12 flex-1 rounded-full sm:w-40 sm:flex-none" />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-elfia-line pt-5">
              <Skel className="h-3 w-24" />
              <Skel className="h-9 w-20 rounded-full" />
              <Skel className="h-9 w-24 rounded-full" />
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

function ProductInner() {
  const params = useSearchParams();
  const id = Number(params.get("id"));
  const [p, setP] = useState<Product | null | "missing">(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  /* v1.44.0 — null until "You may also like" has answered, so the rail
     draws card skeletons rather than appearing from nowhere a beat later. */
  const [others, setOthers] = useState<Product[] | null>(null);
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

  /* v1.16.0 — `refresh` re-runs this same fetch when the customer returns
     to the tab or 90s of reading has passed, so a price or discount changed
     in the portal reaches a page that is already open. */
  const refresh = useDataRefresh();
  useEffect(() => {
    if (!id) { setP("missing"); return; }
    setAdded(false); setQty(1);
    void fetch(`/api/v1/products/${id}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not found"))))
      .then((j: { product: Product }) => setP(j.product))
      .catch(() => setP("missing"));
    /* "You may also like" — same collection, never this product. */
    void fetch("/api/v1/products")
      .then((r) => r.json())
      .then((j: { products: Product[] }) => setOthers(j.products))
      .catch(() => setOthers([]));
  }, [id, refresh]);

  /* v1.44.0 — skeleton until the first fetch lands. */
  if (p === null) return <ProductSkeleton />;
  if (p === "missing") {
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-sm text-elfia-muted">This product is no longer available.</p>
        <Link href="/shop" className={`${btnClass} mt-4`}>Back to the shop</Link>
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
  const collection = (p.category ?? "bawal") === "shawl" ? "Shawl" : "Bawal";
  const also = (others ?? []).filter((o) => o.id !== p.id && (o.category ?? "bawal") === (p.category ?? "bawal")).slice(0, 4);

  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8">
      <div className="mx-auto w-full max-w-5xl">
        <nav className="mb-3 flex items-center gap-1.5 text-xs text-elfia-muted">
          <Link href="/shop" className="flex items-center gap-1 hover:text-elfia-deep">
            <Icon name="back" size={14} /> Shop
          </Link>
          <span className="text-elfia-line">/</span>
          <span className="truncate text-elfia-body">{shade}</span>
        </nav>

        <div className="grid gap-7 sm:grid-cols-2 sm:gap-10">
          {/* 3:4 — the shape of the product photography, so the whole shot
              shows here even though the catalogue grid frames it 4:5. */}
          <div className="group relative aspect-[3/4] overflow-hidden rounded-3xl bg-elfia-veil ring-1 ring-elfia-line">
            {/* v1.33.0 — the same hover backdrop the cards and the /catalog
                tiles use, so a cut-out model stands in the ELFIA studio here
                too rather than on a flat pad. Seen only through a cut-out
                photo; an opaque one covers it whole. */}
            {p.image_key && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src="/api/v1/tile-backdrop" alt="" aria-hidden loading="lazy" decoding="async"
                className="absolute inset-0 h-full w-full object-cover object-top opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            )}
            {p.image_key ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imageUrl(p.image_key)} alt={p.name} className="relative h-full w-full object-cover object-top" />
            ) : (
              <div className="flex h-full items-center justify-center text-3xl font-bold tracking-widest text-elfia-rose/40">ELFIA</div>
            )}
            <div className="absolute top-3.5 right-3.5"><WishHeart id={p.id} className="h-10 w-10 shadow-sm" /></div>
            {out && (
              <span className="absolute top-4 left-4 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold tracking-wider text-elfia-body uppercase">
                Sold out
              </span>
            )}
          </div>

          <div className="sm:pt-2">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-elfia-muted uppercase">
              {[p.sku, `${collection} collection`].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-2 text-3xl leading-tight font-bold text-elfia-ink">{shade}</h1>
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
                  <span className="ml-2 align-middle rounded-full bg-elfia-gold px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
                    Save {fmtRM(was - p.price_cents)}
                  </span>
                </>
              )}
            </p>

            {p.description && (
              <p className="mt-5 text-sm leading-relaxed whitespace-pre-wrap text-elfia-body">{p.description}</p>
            )}

            <p className={`mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${
              out ? "bg-elfia-blush text-elfia-body" : low ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${out ? "bg-elfia-muted" : low ? "bg-amber-500" : "bg-emerald-500"}`} />
              {out ? "Sold out — join the list below and we'll tell you first."
                : low ? `Only ${low} left — order soon`
                : counted ? `${counted} pieces available — ready to ship`
                : "In stock — ready to ship"}
            </p>

            {!out && (
              <div ref={buyRef} className="mt-6 flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-elfia-line bg-white">
                  <button type="button" aria-label="Decrease quantity" className="h-12 w-12 text-lg text-elfia-body" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
                  <span className="w-8 text-center text-sm font-semibold tabular-nums">{qty}</span>
                  <button type="button" aria-label="Increase quantity" className="h-12 w-12 text-lg text-elfia-body" onClick={() => setQty((q) => Math.min(maxQty(p), q + 1))}>+</button>
                </div>
                <button type="button" className={`${btnClass} flex-1 sm:flex-none`} onClick={() => { addToCart(p.id, qty); setAdded(true); }}>
                  Add to cart
                </button>
              </div>
            )}

            {added && (
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/cart" className={btnClass}>Go to cart</Link>
                <Link href="/shop" className={btnGhost}>Keep shopping</Link>
              </div>
            )}

            {/* v1.9.0 — the CEO: "thumbnail also should take the actual photo
                of based on the product that customer want to share on the
                WhatsApp or any social platform". The link shared is
                /share/<id> (v1.24.0: the public address — no /api/ in what a
                customer sees), which serves THIS product's photo, name and
                price as the preview tags and then forwards the person to
                this page. Sharing /p?id= directly would show the campaign
                shot for every product — one static page, one set of tags. */}
            <ShareProduct product={p} />

            {out && <NotifyMe product={p} />}

            <ul className="mt-8 space-y-2 border-t border-elfia-line pt-5 text-xs text-elfia-muted">
              <li className="flex items-center gap-2"><Icon name="truck" size={15} className="shrink-0 text-elfia-rose" /> Delivered across Malaysia with tracking.</li>
              <li className="flex items-center gap-2"><Icon name="shield" size={15} className="shrink-0 text-elfia-rose" /> Pay by FPX online banking, DuitNow QR or bank transfer.</li>
              <li className="flex items-center gap-2">
                <Icon name="receipt" size={15} className="shrink-0 text-elfia-rose" />
                <span>See the <Link href="/policies" className="underline hover:text-elfia-deep">delivery &amp; returns policy</Link>.</span>
              </li>
            </ul>
          </div>
        </div>

        {/* v1.44.0 — skeleton until the first fetch lands. */}
        {others === null ? (
          <section className="mt-14" aria-busy="true">
            <SectionHeader title="You may also like" href="/shop" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
              <CardSkeleton n={4} />
            </div>
          </section>
        ) : also.length > 0 && (
          <section className="mt-14">
            <SectionHeader title="You may also like" href="/shop" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">
              {also.map((o) => <ProductCard key={o.id} p={o} compact />)}
            </div>
          </section>
        )}
      </div>

      {/* phone: the buy bar, pinned just above the tab bar. Appears only once
          the real button has scrolled away — see the observer above. */}
      {!out && showBar && (
        <div className="animate-rise above-tabbar fixed inset-x-0 z-30 border-t border-elfia-line bg-white px-4 py-2.5 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-12 shrink-0 items-center rounded-full border border-elfia-line">
              <button type="button" aria-label="Decrease quantity" className="h-12 w-10 text-lg text-elfia-body" onClick={() => setQty((q) => Math.max(1, q - 1))}>−</button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button type="button" aria-label="Increase quantity" className="h-12 w-10 text-lg text-elfia-body" onClick={() => setQty((q) => Math.min(maxQty(p), q + 1))}>+</button>
            </div>
            <button type="button" onClick={() => { addToCart(p.id, qty); setAdded(true); }}
              aria-label={`Add ${shade} to cart`}
              className="h-12 flex-1 rounded-full bg-elfia-deep text-sm font-semibold text-white active:bg-elfia-deeper">
              Add · {fmtRM(p.price_cents * qty)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}

export default function ProductPage() {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductInner />
    </Suspense>
  );
}

"use client";

/**
 * Home — v1.4.0, in the Catalogue look since v1.51.0.
 *
 * v1.51.0: the page opens on the ELFIA promise and one clear button. With no
 * slides uploaded in the portal, the studio's Featured shades take turns in
 * the hero. The moment there are slides, they lead the page as they always
 * have (the Carousel below), because the owner asked for exactly that.
 *
 * The CEO's layout: a soft blush hero, a three-fact trust strip, horizontal
 * rails of New Arrivals and studio picks, the collections strip, and then the
 * catalogue. On a phone this is the app's Home tab; on a desktop it is the
 * shop's front page — same markup, two shapes.
 *
 * Carousel (CEO: "make carousel slide automatically on the main"): the
 * portal's uploaded slides first, then every product an admin marks Featured.
 * Nothing else — since v1.32.0 there are no shipped fallback slides, and with
 * nothing uploaded the carousel simply does not render.
 * Auto-advances every 5s, pauses while the pointer is over it, arrows + dots
 * for manual control, and a featured slide clicks through to its product.
 *
 * NOTHING on this page invents a fact. There is no "best seller" rail because
 * the shop does not yet count sales — the second rail shows what the studio
 * actually marked Featured, which is a real answer to the same question.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  STORE, categoryChips, collectionKey, collectionOf, collectionsOf,
  cutoutHeadroom, fmtRM, imageUrl, isSoldOut, shadesOf, slideFraming, sortProducts, splitName,
  type PortalSlide, type Product,
} from "@/lib/config";

import { useStoreConfig } from "./chrome";
import { useLang } from "./lang";
import { BuyingFacts, CardSkeleton, Icon, Photo, ProductCard, SectionHeader, Skel, SkelText, useDataRefresh } from "./ui";

interface Slide {
  image: string; title: string; subtitle: string; href?: string;
  /* v1.11.0 — the cut-out model who steps out of the banner. */
  cutout?: string; cutoutSide?: "left" | "right"; cutoutScale?: number;
  /** CSS object-position — which part of the photo survives the crop. */
  position?: string;
  /** v1.9.0 — how far the photo is zoomed in. 1 = every edge visible. */
  scale?: number;
}

/* v1.53.2 — the owner: "when I reload, the photo appear quite loading". The
   photo is light, but it had to wait for the page's code and then the product
   list before anyone asked for it. So this runs while the page is still being
   read: it asks for the product list at once, and puts up the photo this
   browser showed here last time. Only the photo is remembered, never a price;
   the name and price beside it still wait for the live list. It goes up as a
   style rule: an <img> put in here is thrown out when React takes the page
   over. */
const HERO_KEY = "elfia_hero_photo";
type EarlyWindow = Window & { elfiaProducts?: Promise<ProductList> };
type ProductList = { products: Product[]; slides?: PortalSlide[] };
const EARLY = `try{window.elfiaProducts=fetch("/api/v1/products").then(function(r){return r.json()});window.elfiaProducts.catch(function(){})}catch(e){}
try{var u=localStorage.getItem("${HERO_KEY}");if(u&&u[0]==="/"){u=JSON.stringify(u);var i=new Image();i.fetchPriority="high";i.src=JSON.parse(u);var s=document.createElement("style");s.textContent="#hero-last{background:url("+u+") bottom/contain no-repeat}#hero-last~.hero-wait{display:none}";document.head.appendChild(s)}}catch(e){}`;

function rememberHero(img: HTMLImageElement) {
  try {
    const u = new URL(img.currentSrc);
    if (u.origin === location.origin) localStorage.setItem(HERO_KEY, u.pathname + u.search);
  } catch { /* private mode */ }
}

/** The list EARLY asked for. Handed over once: later refreshes ask again. */
function takeEarly(): Promise<ProductList> | undefined {
  const w = window as EarlyWindow;
  const early = w.elfiaProducts;
  delete w.elfiaProducts;
  return early;
}

function Carousel({ slides, headroom = 0 }: { slides: Slide[]; headroom?: number }) {
  const { t } = useLang();
  const [idx, setIdx] = useState(0);
  const paused = useRef(false);
  /* v1.11.0 — the room reserved above the banner is a fraction of the
     banner's own height, and the banner's height comes from its aspect
     ratio, which changes with the viewport. So it is measured rather than
     guessed — the same lesson as the tab bar, where a guessed clearance was
     shorter than the bar on a notched iPhone. */
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [cardH, setCardH] = useState(0);
  useEffect(() => {
    const el = trackRef.current;
    if (!el || headroom <= 0) return;
    const measure = () => setCardH(el.getBoundingClientRect().height);
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el, { box: "border-box" });
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, [headroom, slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      if (!paused.current) setIdx((i) => (i + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (slides.length === 0) return null;
  return (
    /* v1.11.0 — the CEO's reference: the model stands OUT of the banner.
       The trick is not a 3D transform, it is where the clipping happens. The
       carousel must still clip sideways (that is how the slides slide), and
       CSS cannot clip one axis and not the other — so instead the track gets
       PADDING above it, equal to the tallest cut-out's overhang, and the
       cut-out rises into that reserved space. The card's own background
       stops at its rounded edge, so she reads as standing in front of it.
       No cut-outs anywhere = headroom 0 = the hero is exactly as it was. */
    <div className="group/car relative overflow-hidden"
      style={headroom > 0 && cardH > 0 ? { paddingTop: Math.round(cardH * headroom) } : undefined}
      onMouseEnter={() => { paused.current = true; }}
      onMouseLeave={() => { paused.current = false; }}>
      <div ref={trackRef} className="flex transition-transform duration-700 ease-out"
        style={{ transform: `translateX(-${idx * 100}%)` }}>
        {slides.map((s, i) => {
          const inner = (
            /* The CARD clips (rounded corners, the photo, the wash); the
               slide around it does NOT, so the cut-out can rise above the
               card's top edge into the room reserved by the container. */
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-elfia-blush shadow-sm ring-1 ring-elfia-line sm:aspect-[21/9]">
              {/* v1.12.2 — the backdrop, and the CEO's third "offset".
                  The studio shoots PORTRAIT (896x1200); the banner is 4:3 on
                  a phone and 21:9 on a desktop. A contained portrait photo in
                  a landscape banner therefore leaves the blush showing down
                  both sides, and measured at her own zoom of 150% those gaps
                  were 29px wide each: the photo read as sitting off-centre in
                  a box that did not fit it. Turning the zoom up to 180% would
                  close them on a phone and still leave them on a desktop,
                  which is not a setting anyone can get right once.
                  So the same photo is laid in behind, COVERING the banner and
                  blurred, and the sharp contained copy sits on top of it. The
                  banner is full-bleed for any photo at any zoom, the CEO's
                  "at least I can see the full" is untouched, and nothing she
                  has already framed in the portal changes.

                  scale-150, not the 110 this was first written with: a CSS
                  blur samples past the element's own edge, finds nothing
                  there, and fades to transparent — so a 40px blur on a box
                  the exact size of the banner left a 40px see-through band
                  down every side, and the blush came back through it. Caught
                  by painting the banner lime and looking for lime in the
                  pixels, which is what rail-check.mjs now does on every run.
                  The overhang has to stay larger than the blur radius. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt="" aria-hidden data-slide-backdrop
                className="absolute inset-0 h-full w-full scale-150 object-cover blur-2xl"
                style={{ objectPosition: s.position ?? "50% 50%" }}
                loading={i === 0 ? "eager" : "lazy"} />
              {/* A blush veil over the blur so the backdrop reads as the
                  shop's own ground rather than a smeared photograph. */}
              <div className="absolute inset-0 bg-elfia-blush/45" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {/* v1.9.0 — the portal's zoom. The photo is laid in whole
                  (object-contain) and then scaled up around its focus point,
                  so 100% shows every edge and anything higher fills and
                  crops. One dial, no switch. */}
              <img src={s.image} alt={s.title}
                /* `relative` is load-bearing: the backdrop above is
                   positioned, and a positioned box paints over a static one
                   whatever the source order. Without it a slide left at 100%
                   zoom (no transform, so no stacking context of its own)
                   would be drawn UNDERNEATH its own blurred backdrop. */
                className="relative h-full w-full object-contain"
                style={{
                  objectPosition: s.position ?? "50% 50%",
                  transform: s.scale && s.scale !== 1 ? `scale(${s.scale})` : undefined,
                  transformOrigin: s.position ?? "50% 50%",
                }}
                loading={i === 0 ? "eager" : "lazy"} />
              {/* A rose wash rather than a black scrim — the blush palette
                  stays intact and the type still passes contrast. */}
              <div className={`absolute inset-0 bg-gradient-to-r ${
                s.cutout && s.cutoutSide === "left"
                  ? "from-transparent via-[#40292f]/35 to-[#40292f]/75"
                  : "from-[#40292f]/75 via-[#40292f]/35 to-transparent"}`} />
              <div className={`absolute bottom-6 max-w-md sm:bottom-10 ${
                s.cutout && s.cutoutSide === "left"
                  ? "right-5 left-auto text-right sm:right-10"
                  : "right-5 left-5 sm:left-10"} ${s.cutout ? "max-w-[60%] sm:max-w-md" : ""}`}>
                <p className="text-2xl leading-tight font-bold text-white drop-shadow-sm sm:text-4xl">{s.title}</p>
                <p className="mt-1.5 text-sm text-white/85 sm:text-base">{s.subtitle}</p>
                <span className="mt-4 inline-flex h-10 items-center rounded-full bg-white px-5 text-xs font-semibold text-elfia-deep sm:text-sm">
                  {s.href ? t("Lihat warna ini", "View this shade") : t("Beli sekarang", "Shop now")}
                </span>
              </div>

            </div>
          );

          /* She stands on the card's floor and rises past its top edge — so
             she is a SIBLING of the card, not a child of it, inside a
             wrapper the same size as the card. A child would be clipped by
             the very box she is meant to step out of. */
          const framed = s.cutout ? (
            <div className="relative">
              {inner}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cutout} alt="" aria-hidden
                className={`pointer-events-none absolute bottom-0 w-auto max-w-[58%] object-contain object-bottom drop-shadow-2xl ${
                  s.cutoutSide === "left" ? "left-1 sm:left-6" : "right-1 sm:right-6"}`}
                style={{ height: `${s.cutoutScale ?? 118}%` }}
                loading={i === 0 ? "eager" : "lazy"} />
            </div>
          ) : inner;
          return (
            <div key={i} className="w-full shrink-0">
              {s.href ? <Link href={s.href}>{framed}</Link> : <Link href="/shop">{framed}</Link>}
            </div>
          );
        })}
      </div>
      {slides.length > 1 && (
        <>
          <button type="button" aria-label={t("Slaid sebelumnya", "Previous slide")}
            className="absolute top-1/2 left-3 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-elfia-deep transition-opacity hover:bg-white sm:flex sm:opacity-0 sm:group-hover/car:opacity-100"
            onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}>
            <Icon name="chevron" size={16} strokeWidth={2} className="rotate-180" />
          </button>
          <button type="button" aria-label={t("Slaid seterusnya", "Next slide")}
            className="absolute top-1/2 right-3 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-elfia-deep transition-opacity hover:bg-white sm:flex sm:opacity-0 sm:group-hover/car:opacity-100"
            onClick={() => setIdx((i) => (i + 1) % slides.length)}>
            <Icon name="chevron" size={16} strokeWidth={2} />
          </button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {slides.map((_, i) => (
              <button key={i} type="button" aria-label={t(`Slaid ${i + 1}`, `Slide ${i + 1}`)}
                className={`h-1.5 rounded-full transition-all ${i === idx ? "w-6 bg-white" : "w-1.5 bg-white/50"}`}
                onClick={() => setIdx(i)} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/** v1.64.0 — the promise, animated the way it reads. "First Sight," comes into
    view once, as if light were crossing cloth. "Forever Yours" follows, and the
    light comes back over it each time `pass` changes. It is one line at a time,
    never letter by letter: that would lose the kerning, and a screen reader
    would spell it out. It is all CSS, so it starts before the page's code does. */
function Tagline({ pass = 0 }: { pass?: number }) {
  const { t } = useLang();
  const [first, ...rest] = t(STORE.tagline).split(", ");
  if (rest.length === 0) return <>{t(STORE.tagline)}</>;
  return (
    <>
      <span className="tagline-line">{first},</span>{" "}
      <span className="tagline-line tagline-second">
        <span key={pass} className={`tagline-sheen ${pass === 0 ? "tagline-sheen-first" : ""}`}>{rest.join(", ")}</span>
      </span>
    </>
  );
}

/** v1.51.0 — the front of the shop: the promise, the prices, one button, and a
    Featured shade standing in the catalogue's circle. The shades take turns
    (the owner asked for a front that moves by itself), stop while someone is
    pointing at or tabbing through them, and stop for good once a shade is
    picked, paused, or the device asks for less motion. */
function Hero({ shades, from }: { shades: Product[] | null; from: { label: string; cents: number }[] | null }) {
  const { lang, t } = useLang();
  const [idx, setIdx] = useState(0);
  const [auto, setAuto] = useState(true);
  /* The first photo is simply there; only the ones that take its place fade in.
     `pass` counts them, and sends the light over the headline each time. */
  const [pass, setPass] = useState(0);
  const moved = pass > 0;
  const [ready, setReady] = useState(false);
  const held = useRef(false);
  const n = shades?.length ?? 0;
  useEffect(() => {
    if (n < 2 || !auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => { if (!held.current) { setPass((x) => x + 1); setIdx((i) => (i + 1) % n); } }, 6000);
    return () => clearInterval(timer);
  }, [n, auto]);
  const p = n ? shades![idx % n]! : null;
  const lines = (from ?? []).map((f) => {
    const price = fmtRM(f.cents).replace(" ", "\u00a0");
    return t(`${f.label} dari ${price}`, `${f.label} from ${price}`);
  });

  return (
    <section className="relative overflow-hidden bg-elfia-blush bg-cover bg-center" style={{ backgroundImage: "url(/brand/satin.webp)" }}
      onMouseEnter={() => { held.current = true; }} onMouseLeave={() => { held.current = false; }}
      onFocus={() => { held.current = true; }} onBlur={() => { held.current = false; }}>
      <div className="mx-auto grid w-full max-w-shop grid-cols-1 px-5 sm:px-6 lg:min-h-[36rem] lg:grid-cols-2 lg:px-10 xl:min-h-[40rem]">
        <div className="relative z-10 pt-9 pb-5 lg:self-center lg:py-14">
          {/* The longer Bahasa Malaysia line is set smaller, to stay on two lines. */}
          <h1 className={`${lang === "en" ? "!text-[clamp(3.25rem,7.2vw,7rem)]" : "!text-[min(9.4vw,3.25rem)] lg:!text-[min(4.2vw,4.25rem)]"} !leading-[0.95] text-elfia-ink`}><Tagline pass={pass} /></h1>
          {/* Two lines, as tall as the text: one line made the photo jump on a phone. */}
          {from === null ? <SkelText lines={2} className="mt-5 flex h-[3.1rem] w-64 max-w-full flex-col justify-around space-y-0" /> : (
            <p className="mt-5 max-w-[24rem] text-lg leading-snug text-elfia-ink">
              {lines.length > 0 ? `${lines.join(". ")}. ` : ""}{t("Pesan terus daripada ELFIA.", "Order direct from ELFIA.")}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href="/shop" className="inline-flex h-14 items-center bg-elfia-deep px-8 text-base font-semibold text-white transition-colors hover:bg-elfia-deeper">
              {t("Lihat semua warna", "Shop all shades")}
            </Link>
            <Link href="/catalog" className="inline-flex h-12 items-center text-base font-semibold text-elfia-deep underline underline-offset-4">
              {t("Lihat katalog", "See the catalog")}
            </Link>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-md lg:absolute lg:right-[4%] lg:bottom-0 lg:aspect-auto lg:h-full lg:w-[46%] lg:max-w-[42rem]">
          <span className="absolute top-1/2 left-1/2 h-[82%] max-w-full -translate-x-1/2 -translate-y-1/2 rounded-full bg-elfia-mauve" style={{ aspectRatio: 1 }} />
          {/* Painted by EARLY, before React; gone once the live photo is up. */}
          {!ready && <div id="hero-last" className="absolute inset-0" aria-hidden />}
          <script dangerouslySetInnerHTML={{ __html: EARLY }} />
          {shades === null && <Skel className="hero-wait absolute bottom-0 left-1/2 h-3/4 w-1/2 -translate-x-1/2" />}
          {p && (
            <Link href={`/p?id=${p.id}`} aria-label={t(`Lihat ${splitName(p.name).shade}, ${fmtRM(p.price_cents)}`, `See ${splitName(p.name).shade}, ${fmtRM(p.price_cents)}`)} className="absolute inset-0 block">
              <Photo key={p.id} k={p.image_key!} alt="" eager sizes="(min-width: 1024px) 45vw, 100vw"
                onLoad={(img) => { setReady(true); if (!moved) rememberHero(img); }}
                className={`${moved ? "animate-reveal " : ""}absolute inset-0 h-full w-full object-contain object-bottom`} />
            </Link>
          )}
          {p && (
            <div className="absolute right-0 bottom-4 left-0 flex items-end justify-between gap-3 lg:bottom-7">
              <Link href={`/p?id=${p.id}`} className="bg-elfia-mauve px-4 py-2.5 text-elfia-ink">
                <span className="display block text-xl">{splitName(p.name).shade}</span>
                <span className="block text-sm font-semibold">{fmtRM(p.price_cents)}</span>
              </Link>
              {n > 1 && (
                <button type="button" onClick={() => { setAuto(false); setPass((x) => x + 1); setIdx((i) => (i + 1) % n); }}
                  className="flex h-12 items-center gap-1 bg-white px-4 text-sm font-semibold text-elfia-deep hover:bg-elfia-veil">
                  {t("Seterusnya", "Next shade")} <Icon name="chevron" size={16} strokeWidth={2} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** A rail of tiles that scrolls sideways on a phone and lays out as a grid on
    a desktop — the app pattern the CEO's layout uses for New Arrivals. */
function ProductRail({ items }: { items: Product[] }) {
  if (items.length === 0) return null;
  return (
    <>
      <div className="rail -mx-4 px-4 lg:hidden">
        {items.map((p) => (
          <div key={p.id} className="rail-item w-[62vw] max-w-[260px]">
            <ProductCard p={p} compact />
          </div>
        ))}
      </div>
      <div className="hidden gap-5 lg:grid lg:grid-cols-4">
        {items.slice(0, 4).map((p) => (
          <div key={p.id}>
            <ProductCard p={p} />
          </div>
        ))}
      </div>
    </>
  );
}

export default function Home() {
  const { t } = useLang();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [portalSlides, setPortalSlides] = useState<PortalSlide[]>([]);
  const [tab, setTab] = useState<string>("all");

  /* v1.16.0 — `refresh` re-runs this same fetch when the customer returns
     to the tab or 90s of reading has passed, so a price or discount changed
     in the portal reaches a page that is already open. */
  const refresh = useDataRefresh();
  useEffect(() => {
    const fresh = () => fetch("/api/v1/products").then((r) => r.json() as Promise<ProductList>);
    void (takeEarly()?.catch(fresh) ?? fresh())
      .then((j) => {
        /* v1.65.0 — add-ons are offered beside an order, not among the shades. */
        setProducts(shadesOf(j.products));
        if (Array.isArray(j.slides)) setPortalSlides(j.slides);
      })
      .catch(() => setProducts([]));
  }, [refresh]);

  const all = products ?? [];

  /* v1.32.0 (CEO: "I want Homepage carousel only appear for my uploaded!")
     — the carousel is the portal's, full stop. The shipped campaign pair
     that used to stand in when the portal had no slides is gone: no portal
     slides (and no Featured products) = no carousel at all, which is what
     "only my uploaded" means. Featured products still ride after the portal
     set, because those are his uploads too. */
  const heroSlides: Slide[] = portalSlides.map((s) => {
        /* v1.8.0 (CEO: "I want to adjustable the photo … it is look too zoom")
           — the crop is no longer this file's guess. The portal aims it. */
        const f = slideFraming(s);
        return {
          image: imageUrl(s.image_key),
          title: s.title ?? "",
          subtitle: s.subtitle ?? "",
          position: f.position,
          scale: f.scale,
          /* v1.11.0 — the cut-out, when the portal has given this slide one. */
          ...(s.cutout_key ? {
            cutout: imageUrl(s.cutout_key),
            cutoutSide: (s.cutout_side === "left" ? "left" : "right") as "left" | "right",
            cutoutScale: Math.min(160, Math.max(100, Math.round(Number(s.cutout_scale)) || 118)),
          } : {}),
        };
      });

  const slides: Slide[] = [
    ...heroSlides,
    ...all
      .filter((p) => p.featured === 1 && p.image_key)
      .map((p) => ({
        image: imageUrl(p.image_key),
        title: splitName(p.name).shade,
        subtitle: t(`${fmtRM(p.price_cents)} — beli sekarang`, `${fmtRM(p.price_cents)} — shop now`),
        href: `/p?id=${p.id}`,
      })),
  ];

  /* "New" = most recently added, which is what the id order means here.
     "Studio picks" = what an admin actually marked Featured. Both are facts
     the shop already holds; neither is a made-up ranking. */
  /* A sold-out shade can still be found in the shop, but it does not take one
     of the few places on the front page. */
  const buyable = sortProducts(all, "featured").filter((p) => !isSoldOut(p));
  const newest = [...buyable].sort((a, b) => b.id - a.id).slice(0, 6);
  const picks = buyable.filter((p) => p.featured === 1).slice(0, 6);

  /* v1.10.0 — collections come from the portal now, so both the strip and
     the filter chips are derived from the products in hand. A collection
     with nothing in it cannot appear, because a collection IS its products. */
  const groups = collectionsOf(all).map((g) => ({ g, items: all.filter(g.match) }))
    .filter((x) => x.items.length > 0);
  const chips = categoryChips(all);

  const inTab = (p: Product) => tab === "all" || collectionKey(collectionOf(p)) === tab;
  /* "All" deals one from each collection in turn, so the first screen shows
     that the shop sells both bawal and shawls. */
  const shelves = chips.map((c) => buyable.filter((p) => collectionKey(collectionOf(p)) === c.key));
  const shown = tab !== "all" ? buyable.filter(inTab)
    : Array.from({ length: Math.max(0, ...shelves.map((s) => s.length)) }, (_, i) => shelves.flatMap((s) => s[i] ?? [])).flat();

  const heroShades = products === null ? null
    : ((l) => (l.some((p) => p.featured === 1) ? l.filter((p) => p.featured === 1) : l).slice(0, 5))(buyable.filter((p) => p.image_key));
  const heroFrom = products === null ? null : groups.filter((x) => x.g.key !== "featured").slice(0, 2)
    .map((x) => ({ label: x.g.label, cents: Math.min(...x.items.map((p) => p.price_cents)) }));
  const config = useStoreConfig();
  const counts = (key: string) => buyable.filter((p) => key === "all" || collectionKey(collectionOf(p)) === key).length;

  return (
    <main>
      {portalSlides.length > 0 ? (
        <div className="px-4 pt-4 sm:px-6 sm:pt-8 lg:px-10">
          <div className="mx-auto w-full max-w-shop">
            <Carousel slides={slides} headroom={cutoutHeadroom(portalSlides)} />
            <h1 className="mt-8 text-elfia-ink"><Tagline /></h1>
          </div>
        </div>
      ) : <Hero shades={heroShades} from={heroFrom} />}

      <div className="px-4 pb-16 sm:px-6 lg:px-10">
        <div className="mx-auto w-full max-w-shop">
          {/* the shades, straight after the hero */}
          <section className="scroll-mt-28 pt-12 sm:pt-16" id="shop">
            <SectionHeader title={t("Cari warna anda", "Find your shade")} href="/shop" />
            {/* The collection tabs (v0.2.0): the coarse Bawal / Shawl split,
                while /shop does the finer filtering and sorting. */}
            <div className="flex flex-wrap gap-6" data-testid="category-tabs">
              {[{ key: "all", label: t("Semua", "All") }, ...chips].map((c) => (
                <button key={c.key} type="button" aria-pressed={tab === c.key}
                  className={`h-11 border-b-2 text-[15px] transition-colors ${
                    tab === c.key ? "border-elfia-deep font-semibold text-elfia-deep" : "border-transparent font-medium text-elfia-muted hover:text-elfia-deep"}`}
                  onClick={() => setTab(c.key)}>
                  {c.label}
                  {products && <span className="ml-1.5 text-[13px] opacity-75">{counts(c.key)}</span>}
                </button>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-x-2 gap-y-7 sm:grid-cols-3 sm:gap-x-3.5 sm:gap-y-9 lg:grid-cols-4" data-testid="product-grid">
              {products === null
                ? <CardSkeleton n={8} />
                : shown.slice(0, 8).map((p) => <ProductCard key={p.id} p={p} />)}
            </div>
            {products !== null && shown.length === 0 && (
              <p className="mt-10 text-elfia-body">{t("Tiada apa-apa untuk dibeli di sini buat masa ini. Sila jenguk semula selepas live akan datang.", "Nothing to buy here right now. Please check back after the next live.")}</p>
            )}
            {shown.length > 8 && (
              <Link href={tab === "all" ? "/shop" : `/shop?c=${encodeURIComponent(tab)}`}
                className="mt-10 flex h-14 items-center justify-center border border-elfia-deep text-base font-semibold text-elfia-deep transition-colors hover:bg-elfia-deep hover:text-white sm:mx-auto sm:w-80">
                {t(`Lihat semua ${tab === "all" ? all.length : all.filter(inTab).length} warna`,
                  `See all ${tab === "all" ? all.length : all.filter(inTab).length} shades`)}
              </Link>
            )}
          </section>
        </div>
      </div>

      {/* what a buyer wants to know, on the catalogue's mauve */}
      <section className="bg-elfia-mauve/45 px-4 py-10 sm:px-6 lg:px-10" aria-label={t("Penghantaran, bayaran dan pemulangan", "Delivery, payment and returns")}>
        <BuyingFacts config={config} className="mx-auto w-full max-w-shop md:grid-cols-3" />
      </section>

      <div className="px-4 pb-4 sm:px-6 lg:px-10">
        <div className="mx-auto w-full max-w-shop">
          {groups.length > 0 && (
            <section className="pt-14">
              <SectionHeader title={t("Beli ikut koleksi", "Shop by collection")} href="/categories" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {groups.map(({ g, items }, n) => {
                  /* A different face on each tile: Exclusive overlaps the others. */
                  const faces = items.filter((p) => p.image_key);
                  const face = faces[n % Math.max(1, faces.length)];
                  return (
                    <Link key={g.key} href={`/shop?c=${encodeURIComponent(g.key)}`}
                      className="group relative flex h-44 items-center overflow-hidden bg-elfia-blush pl-5 sm:h-60">
                      <span className="relative z-10 max-w-[55%]">
                        <span className="display block text-3xl text-elfia-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{g.label}</span>
                        <span className="mt-1 block text-[15px] text-elfia-body">{t(`${items.length} warna`, `${items.length} shade${items.length === 1 ? "" : "s"}`)}</span>
                      </span>
                      <span className="absolute top-1/2 right-[-6%] aspect-square h-[88%] -translate-y-1/2 rounded-full bg-elfia-mauve" />
                      {face && <Photo k={face.image_key!} alt="" sizes="240px" className="absolute right-0 bottom-0 h-full w-auto" />}
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <section className="pt-14">
            <SectionHeader title={t("Baru tiba", "New arrivals")} href="/shop" hint={t("Warna terbaru di kedai kami", "The latest shades into the shop")} />
            {products === null
              ? <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4"><CardSkeleton n={4} /></div>
              : <ProductRail items={newest} />}
          </section>

          {picks.length > 0 && (
            <section className="pt-14">
              <SectionHeader title={t("Pilihan studio", "Studio picks")} href="/shop?c=featured" hint={t("Dipilih khas daripada koleksi kami", "Hand-picked from the range")} />
              <ProductRail items={picks} />
            </section>
          )}

          {/* the catalog (v1.15.0), on its own cloth */}
          <Link href="/catalog" className="mt-16 flex min-h-64 flex-col items-start justify-center bg-elfia-blush bg-cover bg-center p-6 sm:min-h-80 sm:p-12"
            style={{ backgroundImage: "url(/brand/satin.webp)" }}>
            <span className="display block text-4xl text-elfia-ink sm:text-6xl">{t("Katalog ELFIA", "The ELFIA catalog")}</span>
            <span className="mt-3 block max-w-sm text-base text-elfia-ink">{t("Semua warna dalam satu halaman, dengan harga hari ini. Lihat di sini atau buka PDF.", "Every shade on one page, with today's prices. Browse it here or open the PDF.")}</span>
            <span className="mt-5 inline-flex h-12 items-center border border-elfia-deep px-6 text-[15px] font-semibold text-elfia-deep">{t("Buka katalog", "Open the catalog")}</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

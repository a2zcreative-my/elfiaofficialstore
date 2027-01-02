"use client";

/**
 * Shared storefront pieces — v1.4.0.
 *
 * The CEO's layout repeats the same four things on every screen: a rounded
 * white panel, a product tile with a heart on the photo, a section header with
 * a "View all" on the right, and a row of soft-pink icon pads. They live here
 * once so the phone app and the desktop shop can never drift apart, and so a
 * change to the card shape happens in ONE file.
 *
 * Everything in here is client-side: the heart reads localStorage.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import {
  WISH_EVENT, addToCart, collectionLabel, comparePrice, flashCountdown, flashLeftMs, fmtRM, imageUrl, isSoldOut, lowStock,
  maxQty, readCart, readWishlist, splitName, toggleWish,
  type Product, type StoreConfig,
} from "@/lib/config";
import { productPath } from "@/lib/known";
import type { Bi } from "@/lib/lang";
import LIGHT from "@/lib/photos.json";
import LOOKS from "@/lib/looks.json";
import { LOOK_WIDTH, ZOOMS, closeUp, clothAt, lookOf, type Look } from "@/lib/look";

import { useLang } from "./lang";

/* ---------- icons ----------
   One 24px stroke set, so nothing on the storefront looks borrowed. */

export type IconName =
  | "home" | "bag" | "grid" | "heart" | "user" | "cart" | "search" | "chevron"
  | "back" | "filter" | "sort" | "bell" | "truck" | "box" | "receipt" | "ticket"
  | "gift" | "pin" | "clock" | "check" | "spark" | "shield" | "clock-history"
  /* v1.15.0 — the catalog page: a link to the PDF, and a way out of the
     full-screen page view. */
  | "download" | "close"
  /* v1.65.0 — the order sheet and the receipt: take a line out. */
  | "bin";

const PATHS: Record<IconName, React.ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5.5 9.5V20a1 1 0 0 0 1 1H10v-5.5h4V21h3.5a1 1 0 0 0 1-1V9.5" /></>,
  bag: <><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" /><path d="M3 6h18" /><path d="M16 10a4 4 0 0 1-8 0" /></>,
  grid: <><rect x="3" y="3" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="2" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="2" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" /></>,
  heart: <path d="M12 20.5 4.2 13a4.8 4.8 0 0 1 6.8-6.8l1 1 1-1A4.8 4.8 0 0 1 19.8 13Z" />,
  user: <><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>,
  cart: <><circle cx="9.5" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /><path d="M2.5 3h2.2l2.4 11.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.55L21 8H6" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-3.6-3.6" /></>,
  chevron: <path d="m9 5 7 7-7 7" />,
  back: <><path d="M20 12H4" /><path d="m10 6-6 6 6 6" /></>,
  filter: <><path d="M4 6h16" /><path d="M7 12h10" /><path d="M10 18h4" /></>,
  sort: <><path d="M7 4v16" /><path d="m3.5 16.5 3.5 3.5 3.5-3.5" /><path d="M17 20V4" /><path d="m13.5 7.5 3.5-3.5 3.5 3.5" /></>,
  bell: <><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6.5-2 6.5h16S18 14 18 9" /><path d="M13.7 19.5a2 2 0 0 1-3.4 0" /></>,
  truck: <><path d="M2.5 6.5h11v10h-11z" /><path d="M13.5 10h4l3 3v3.5h-7z" /><circle cx="7" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /></>,
  box: <><path d="m3.5 7.5 8.5-4.5 8.5 4.5v9L12 21l-8.5-4.5Z" /><path d="m3.5 7.5 8.5 4.5 8.5-4.5" /><path d="M12 12v9" /></>,
  receipt: <><path d="M5 3h14v18l-2.3-1.6-2.4 1.6L12 19.4 9.7 21l-2.4-1.6L5 21Z" /><path d="M9 8h6" /><path d="M9 12h6" /></>,
  ticket: <><path d="M3 8.5A2.5 2.5 0 0 0 5.5 6h13A2.5 2.5 0 0 0 21 8.5v1a2.5 2.5 0 0 0 0 5v1a2.5 2.5 0 0 0-2.5 2.5h-13A2.5 2.5 0 0 0 3 15.5v-1a2.5 2.5 0 0 0 0-5Z" /><path d="M12 7v2" /><path d="M12 15v2" /></>,
  gift: <><path d="M3.5 11h17v9.5h-17z" /><path d="M2.5 7h19v4h-19z" /><path d="M12 7v13.5" /><path d="M12 7S10.5 3 8.2 3a2.2 2.2 0 0 0 0 4Z" /><path d="M12 7s1.5-4 3.8-4a2.2 2.2 0 0 1 0 4Z" /></>,
  pin: <><path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11Z" /><circle cx="12" cy="10" r="2.6" /></>,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
  "clock-history": <><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" /><path d="M3 4v4.5h4.5" /><path d="M12 8v4.2l2.8 1.8" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  spark: <><path d="M12 3.5 13.9 9l5.6 2-5.6 2-1.9 5.5L10.1 13 4.5 11l5.6-2Z" /><path d="M18.5 4v3" /><path d="M20 5.5h-3" /></>,
  shield: <><path d="M12 3 5 6v6c0 4.2 3 7.5 7 9 4-1.5 7-4.8 7-9V6Z" /><path d="m9 12 2 2 4-4" /></>,
  download: <><path d="M12 3.5v11" /><path d="m7.5 10 4.5 4.5 4.5-4.5" /><path d="M4.5 19.5h15" /></>,
  close: <><path d="m6 6 12 12" /><path d="m18 6-12 12" /></>,
  bin: <><path d="M4.5 7h15" /><path d="M9.5 7V4.5h5V7" /><path d="m6.5 7 1 13.5h9l1-13.5" /><path d="M10 11v6" /><path d="M14 11v6" /></>,
};

export function Icon({ name, size = 22, className = "", strokeWidth = 1.6 }: {
  name: IconName; size?: number; className?: string; strokeWidth?: number;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}

/* ---------- keeping prices honest on a page already open ---------- */

/**
 * v1.16.0 — a counter that ticks whenever the shop should re-read its prices.
 *
 * The CEO: "How to make all the pages automatically update the prices and
 * promotion/discount?"
 *
 * Almost all of it already worked. Every page fetches /api/v1/products when
 * it mounts, the Worker sends `Cache-Control: no-store` so nothing caches a
 * price, and the portal's changes reach the store within a minute. What was
 * missing is the case nobody notices: a page ALREADY OPEN.
 *
 * Someone opens the shop, is distracted, comes back an hour later — and is
 * reading last hour's prices, because the fetch only ever ran on mount. A
 * discount started in the meantime is invisible to exactly the customer who
 * is still browsing. (Nobody could ever PAY a stale price: checkout re-prices
 * every line from the database. But being shown one number and charged
 * another is its own kind of wrong.)
 *
 * So the shop re-reads when the tab becomes visible again, when the window
 * regains focus, and on a slow timer while the tab is actually being looked
 * at. The timer deliberately does NOT run in a hidden tab: a shop left open
 * in a background tab overnight should not poll a worker 480 times.
 *
 * Pages use it by putting the value in their fetch effect's dependencies —
 * one line each, and the fetch they already had does the rest.
 */
const REFRESH_MS = 90_000;

/* ONE signal for the whole app, not one per component. Two reasons:
   the header and the page beneath it must re-read at the SAME moment (a
   banner promising free delivery over RM 45 while the page below prices it
   at RM 50 is worse than either number being briefly old), and a single
   interval is a single interval however many components are listening. */
let tickValue = 0;
const listeners = new Set<() => void>();
let wired = false;

function bump() {
  tickValue += 1;
  for (const f of listeners) f();
}

function wire() {
  if (wired || typeof window === "undefined") return;
  wired = true;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") bump();
  });
  window.addEventListener("focus", bump);
  /* Ninety seconds is longer than the portal's own one-minute sync, so a
     change made in the portal has always reached the store before the shop
     asks for it again. It does NOT run in a hidden tab: a shop left open in
     a background tab overnight should not poll a worker 480 times. */
  window.setInterval(() => {
    if (document.visibilityState === "visible") bump();
  }, REFRESH_MS);
}

export function useDataRefresh(): number {
  const [t, setT] = useState(tickValue);
  useEffect(() => {
    wire();
    const f = () => setT(tickValue);
    listeners.add(f);
    /* A component mounting after a tick has already happened must not sit on
       the stale number it initialised with. */
    setT(tickValue);
    return () => { listeners.delete(f); };
  }, []);
  return t;
}

/* ---------- wishlist heart ---------- */

/** The whole wishlist, live. Any component using it re-renders on a toggle,
    in this tab (WISH_EVENT) and in others (storage). */
export function useWishlist(): number[] {
  const [ids, setIds] = useState<number[]>([]);
  useEffect(() => {
    const sync = () => setIds(readWishlist());
    sync();
    window.addEventListener(WISH_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(WISH_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return ids;
}

export function WishHeart({ id, className = "", plain = false }: { id: number; className?: string; /** No white disc: for use off the photo. */ plain?: boolean }) {
  const ids = useWishlist();
  const on = ids.includes(id);
  const { t } = useLang();
  const [bump, setBump] = useState(false);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? t("Buang daripada kegemaran", "Remove from wishlist") : t("Simpan ke kegemaran", "Save to wishlist")}
      onClick={(e) => {
        e.preventDefault(); e.stopPropagation();   // the card is a link
        const now = toggleWish(id);
        if (now) { setBump(true); setTimeout(() => setBump(false), 300); }
      }}
      className={`flex items-center justify-center rounded-full text-elfia-deep transition-colors ${
        plain ? "h-12 w-12 hover:text-elfia-rose" : "h-11 w-11 bg-white/85 hover:bg-white"} ${className}`}>
      <svg width={plain ? 26 : 24} height={plain ? 26 : 24} viewBox="0 0 24 24" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"
        fill={on ? "currentColor" : "none"} stroke="currentColor" className={bump ? "animate-pop" : ""} aria-hidden="true">
        <path d="M12 20.5 4.2 13a4.8 4.8 0 0 1 6.8-6.8l1 1 1-1A4.8 4.8 0 0 1 19.8 13Z" />
      </svg>
    </button>
  );
}

/* ---------- v1.41.0: the flash-sale pill ----------
   The CEO, 28-08-2026: "ELFIA should have a pill of Flash Sales to make the
   customer attracted."

   v1.54.2 — the owner found the red pill unattractive and picked this from
   three: how much is saved, in red, then the time left, in white. On a card
   too narrow for both, the time drops under the saving.

   The countdown is what makes it work, and it is honest: it ticks off the
   deadline the portal set, and when the clock runs out the pill removes
   ITSELF rather than waiting for the next five-minute sync. A customer who
   watches "2m 04s" reach zero and still sees a sale badge has been told a
   small lie, and it is exactly the kind people notice.

   `compact` is the corner-of-a-card version; the full one sits on the
   product page where there is room for the word "ends".

   Ticks every second only while a sale is actually running: no sale, no
   timer, so a shop with nothing on offer does no work at all. */
export function FlashPill({ p, compact = false }: { p: Product; compact?: boolean }) {
  const { lang, t } = useLang();
  const [left, setLeft] = useState<number | null>(() => flashLeftMs(p));
  useEffect(() => {
    /* Re-read from the product on every tick rather than counting down a
       local number: a sync that changes or ends the sale mid-view is picked
       up, and the tab returning from sleep shows the truth, not a stale
       countdown that kept running in a frozen timer. */
    const tick = () => setLeft(flashLeftMs(p));
    tick();
    if (flashLeftMs(p) === null) return;
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [p]);
  if (left === null) return null;
  /* Rounded down, so the tag never promises more than the price gives. */
  const was = comparePrice(p);
  const off = was ? Math.floor(((was - p.price_cents) * 100) / was) : 0;
  return (
    <span
      className={`inline-flex max-w-full flex-wrap leading-none font-bold ${compact ? "text-xs sm:text-[13px]" : "text-sm"}`}
      /* The countdown changes every second; without this a screen reader
         would announce it endlessly. The label carries the meaning once. */
      role="img"
      aria-label={t(`Jualan kilat${off > 0 ? `, potongan ${off}%` : ""}, tamat dalam ${flashCountdown(left, lang)}`,
        `Flash sale${off > 0 ? `, ${off}% off` : ""}, ends in ${flashCountdown(left, lang)}`)}
    >
      <span aria-hidden className={`bg-elfia-sale text-white ${compact ? "p-2" : "px-3 py-2.5"}`}>
        {off > 0 ? `-${off}%` : t("Jualan", "Sale")}
      </span>
      <span aria-hidden className={`bg-white font-semibold whitespace-nowrap text-elfia-deep tabular-nums ${compact ? "p-2" : "px-3 py-2.5"}`}>
        {compact ? <>{flashCountdown(left, lang)}<span className="max-[374px]:hidden">{t(" lagi", " left")}</span></>
          : t(`Jualan kilat tamat dalam ${flashCountdown(left, lang)}`, `Flash sale ends in ${flashCountdown(left, lang)}`)}
      </span>
    </span>
  );
}

/* ---------- photos (v1.51.0) ---------- */

const light = new Set<string>(LIGHT);

/** v1.52.0 — a light copy made by Cloudflare the first time it is asked for, so
    a photo added in the portal is light at once and nobody runs anything. Free
    up to 5,000 a month (a photo at two widths is two); past that Cloudflare
    sends the original. It needs Transformations switched on for the shop's
    zone (dashboard: Images). While it is off the address answers 404 and
    Photo shows the original. */
const resized = (k: string, width: number) =>
  `/cdn-cgi/image/width=${width},quality=80,fit=scale-down,format=auto,onerror=redirect${imageUrl(k)}`;

/** The light copy of a photo at one width: the file shipped with the site
    where there is one, otherwise Cloudflare's. */
const lightAt = (k: string, width: 400 | 800): string =>
  light.has(k) ? `/photos/${k.split("/").pop()?.replace(/\.\w+$/, "")}-${width}.webp` : resized(k, width);

/** v1.65.0 — the address of a product's small photo, for code that reads its
    pixels rather than showing it (the order's folded pile takes each shade's
    colour from it). */
export const thumbSrc = (k: string): string => (/^products\//.test(k) ? lightAt(k, 400) : imageUrl(k));

/** A product photo. The portal's originals are about 900 KB each, so a light
    one is asked for first: the copy shipped with the site where there is one
    (scratch/make-photos.mjs), otherwise Cloudflare's. If that fails, the
    original is shown. */
export function Photo({ k, alt, sizes, className, eager = false, onLoad }: {
  k: string; alt: string; sizes: string; className?: string; eager?: boolean; onLoad?: (img: HTMLImageElement) => void;
}) {
  const [failed, setFailed] = useState(false);
  /* Only the shop's own media can be resized; "/collection/…" is a plain file. */
  const small = !failed && /^products\//.test(k);
  const at = (width: 400 | 800) => lightAt(k, width);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={small ? "light" : "original"} alt={alt} className={className} decoding="async"
      loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined}
      sizes={small ? sizes : undefined} srcSet={small ? `${at(400)} 400w, ${at(800)} 800w` : undefined}
      src={small ? at(800) : imageUrl(k)} onError={small ? () => setFailed(true) : undefined}
      onLoad={onLoad ? (e) => onLoad(e.currentTarget) : undefined} />
  );
}

/** v1.67.0 — the cloth of a product, close up: a piece of her own photo, at the
    size the portal keeps it. Not a picture of some other cloth. */
const PIECE = 0.34;
export function CloseUp({ k, alt, small = false, className = "" }: { k: string; alt: string; /** A thumbnail. */ small?: boolean; className?: string }) {
  const [look, setLook] = useState<Look | null>((LOOKS as Record<string, Look>)[k] ?? null);
  const [plain, setPlain] = useState(small);
  const [x, y] = look ? clothAt(k, look) : [0.5, 0.65];
  const src = plain ? (small ? thumbSrc(k) : imageUrl(k)) : resized(k, 1080);
  const tall = look?.tall ?? 1.25, high = PIECE * 1.25;
  const left = Math.min(1 - PIECE, Math.max(0, x - PIECE / 2)), top = Math.min(tall - high, Math.max(0, y - high / 2));
  return (
    <span className={`block overflow-hidden bg-elfia-blush ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} decoding="async" className="absolute max-w-none"
        style={{ width: `${100 / PIECE}%`, left: `${(-left / PIECE) * 100}%`, top: `${(-top / high) * 100}%` }}
        onError={() => setPlain(true)} onLoad={look ? undefined : (e) => setLook(measure(e.currentTarget))} />
    </span>
  );
}

/* v1.51.0 — a phone has no cursor, so the photo at the middle of the screen
   lights by itself as she scrolls. Only one is lit at a time. In a row of two
   the left one goes first and the right one next, so every shade has a turn.
   A photo must hold its place for a moment before it lights: a fast scroll
   past twenty shades should not flash twenty times. Not with "reduce motion". */
const spots = new Set<HTMLElement>();
let lit: HTMLElement | null = null;
let waiting: HTMLElement | null = null;
let settle: ReturnType<typeof setTimeout> | undefined;
let pickFrame = 0;

const selfLit = () =>
  window.matchMedia("(hover: none)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function shine(el: HTMLElement | null) {
  clearTimeout(settle);
  waiting = null;
  if (lit && lit !== el) delete lit.dataset.lit;
  lit = el;
  if (el) el.dataset.lit = "";
}

function atMiddle(): HTMLElement | null {
  const h = window.innerHeight, mid = h / 2;
  const seen = [...spots].map((el) => ({ el, r: el.getBoundingClientRect() }))
    .filter(({ r }) => r.top < h * 0.65 && r.bottom > h * 0.35 && r.left > -r.width / 2 && r.right < window.innerWidth + r.width / 2);
  const gap = (r: DOMRect) => Math.abs((r.top + r.bottom) / 2 - mid);
  const near = seen.reduce<(typeof seen)[number] | null>((a, b) => (a && gap(a.r) <= gap(b.r) ? a : b), null);
  if (!near) return null;
  const row = seen.filter(({ r }) => Math.abs(r.top - near.r.top) < 8).sort((a, b) => a.r.left - b.r.left);
  const passed = Math.min(0.99, Math.max(0, (mid - near.r.top) / near.r.height));
  return row[Math.floor(passed * row.length)]!.el;
}

function pick() {
  cancelAnimationFrame(pickFrame);
  pickFrame = requestAnimationFrame(() => {
    if (!selfLit()) return;
    const next = atMiddle();
    if (next === lit) { clearTimeout(settle); waiting = null; return; }
    if (next === waiting && next) return;
    clearTimeout(settle);
    waiting = next;
    settle = setTimeout(() => {
      /* Back to the middle of the photo, wherever a finger last left it. */
      next?.querySelectorAll<HTMLElement>(".spot-pool, .spot-shade").forEach((l) => { l.style.transform = ""; });
      shine(next);
    }, 120);
  });
}

function watch(el: HTMLElement) {
  if (!spots.size) {
    /* capture: the sideways rails scroll themselves, and that does not bubble */
    document.addEventListener("scroll", pick, { passive: true, capture: true });
    window.addEventListener("resize", pick);
  }
  spots.add(el);
  pick();
  return () => {
    spots.delete(el);
    if (lit === el) shine(null);
    if (waiting === el) { clearTimeout(settle); waiting = null; }
    if (!spots.size) {
      document.removeEventListener("scroll", pick, { capture: true });
      window.removeEventListener("resize", pick);
    }
  };
}

/** v1.53.0 — a photo newer than lib/looks.json is measured here, once it has
    loaded. Same origin, so the canvas may be read; if a browser refuses, the
    card shows the photo uncropped. */
export function measure(img: HTMLImageElement): Look | null {
  try {
    const c = document.createElement("canvas");
    c.width = LOOK_WIDTH;
    c.height = Math.round((LOOK_WIDTH * img.naturalHeight) / img.naturalWidth);
    const pen = c.getContext("2d", { willReadFrequently: true })!;
    pen.drawImage(img, 0, 0, c.width, c.height);
    return lookOf(pen.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
  } catch { return null; }
}

/** The photo with a light that follows the cursor (styles: .spot in
    globals.css). The owner asked for the spotlight, and for the ELFIA name to
    appear on the wall behind the model with it: that wall is /tile-backdrop,
    the picture the portal uploads, as it has been since v1.33.0.

    A finger lights the photo where it touches; nothing is captured, so taps
    and scrolling work as before. With "reduce motion" on, the light comes up
    in the middle and stays there. The position is written straight to the
    element: a React render per mouse move would stutter. */
export function Spotlight({ k, alt, sizes, eager, dim = false, close = false, className = "" }: {
  k: string | null; alt: string; sizes: string; eager?: boolean; dim?: boolean; className?: string;
  /** v1.53.0 — a 3:4 card, in close on the scarf. Lit, the photo moves back to
      its full frame, which is what makes room for the ELFIA name above her. */
  close?: boolean;
}) {
  const [found, setFound] = useState<{ k: string; look: Look | null } | null>(null);
  const known = k ? (LOOKS as Record<string, Look>)[k] : undefined;
  const look = known ?? (found?.k === k ? found?.look : null) ?? null;
  const box = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);
  useEffect(() => (box.current ? watch(box.current) : undefined), [k]);
  const move = (e: PointerEvent) => {
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = box.current;
      if (!el) return;
      shine(el);
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const r = el.getBoundingClientRect();
      for (const layer of el.querySelectorAll<HTMLElement>(".spot-pool, .spot-shade"))
        layer.style.transform = `translate(${clientX - r.left}px, ${clientY - r.top}px)`;
    });
  };
  const off = () => {
    cancelAnimationFrame(frame.current);
    /* On a phone the light stays until another photo reaches the middle. */
    if (selfLit()) pick();
    else if (lit === box.current) shine(null);
  };
  if (!k) {
    return <div className={`flex items-center justify-center bg-elfia-blush ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.png" alt="" className="w-1/2 opacity-25" />
    </div>;
  }
  return (
    <div ref={box} className={`spot ${close && look ? "spot-close" : ""} ${className}`}
      style={look ? { "--close": closeUp(look, ZOOMS[k]) } as CSSProperties : undefined}
      onPointerEnter={move} onPointerDown={move} onPointerMove={move} onPointerLeave={off} onPointerCancel={off}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/api/v1/tile-backdrop" alt="" aria-hidden loading="lazy" decoding="async" className="spot-wall" />
      <span className="spot-pool" />
      <Photo k={k} alt={alt} sizes={sizes} eager={eager} className={`spot-photo ${dim ? "opacity-60" : ""}`}
        onLoad={known ? undefined : (img) => setFound({ k, look: measure(img) })} />
      <span className="spot-shade" />
    </div>
  );
}

/* ---------- product tile ----------
   v1.53.0: the scarf fills a 3:4 card. The owner picked this from three drawn
   with the real products, then asked for one standard background in place of
   a colour per shade, so every card stands on ELFIA's linen and the scarf is
   the only colour that changes. The bag on the photo buys it, so a customer
   who knows her shade need not open a page first; it is a sibling of the
   link, not inside it. */

export function ProductCard({ p, compact = false, buy = true }: { p: Product; compact?: boolean; buy?: boolean }) {
  const { t } = useLang();
  const { shade } = splitName(p.name);
  const out = isSoldOut(p);
  const low = lowStock(p);
  /* v1.7.0 — the portal's discount, drawn as a struck price + SALE badge. */
  const was = comparePrice(p);
  /* v1.41.0 — is a flash sale running on this card right now? Read once for
     the badge choice; FlashPill keeps its own second-by-second clock. */
  const flash = flashLeftMs(p) !== null;
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 2500);
    return () => clearTimeout(t);
  }, [said]);
  const add = () => {
    /* Never past what is on the shelf: checkout would refuse the order. */
    const have = readCart().find((l) => l.id === p.id)?.qty ?? 0;
    if (have >= maxQty(p)) { setSaid(t(`Semua ${have} dalam troli`, `All ${have} in cart`)); return; }
    addToCart(p.id, 1);
    setSaid(t("Ditambah", "Added"));
  };
  const badge = "absolute bottom-3 left-3 px-2.5 py-1 text-xs font-semibold";
  return (
    <div className="group flex h-full flex-col">
      <div className="relative">
        <Link href={productPath(p.id)} aria-label={shade} className="block">
          {/* sizes: the photo is drawn half as wide again as the card. */}
          <Spotlight k={p.image_key} alt="" dim={out} close className="aspect-[3/4]"
            sizes="(min-width: 1024px) 38vw, 75vw" />
        </Link>
        {/* v1.41.0 — the flash pill outranks the rest but NOT "Sold out":
            nothing is more useful than knowing she cannot buy it, and two
            badges on one photo is how a card stops being readable. A plain
            sale needs no badge: the old price is struck beside the new. */}
        {out ? <span className={`${badge} bg-white text-elfia-body`}>{t("Habis dijual", "Sold out")}</span>
          : flash ? <span className="pointer-events-none absolute right-16 bottom-3 left-3 flex"><FlashPill p={p} compact /></span>
          : low ? <span className={`${badge} bg-elfia-deep text-white`}>{t(`Tinggal ${low}`, `${low} left`)}</span>
          : null}
        {buy && !out && (
          <button type="button" onClick={add} aria-label={t(`Tambah ${shade} ke troli`, `Add ${shade} to cart`)}
            className={`absolute right-2.5 bottom-2.5 flex h-11 min-w-11 items-center justify-center rounded-full text-[13px] font-semibold transition-colors ${
              said ? "bg-elfia-deep px-4 text-white" : "bg-white/95 text-elfia-deep hover:bg-elfia-deep hover:text-white"}`}>
            {said ? <><Icon name="check" size={16} className="mr-1.5 -ml-0.5" strokeWidth={2.2} />{said}</> : <BagPlus />}
          </button>
        )}
        <span className="sr-only" role="status">{said && `${shade}: ${said}`}</span>
      </div>
      <div className="mt-3 flex flex-1 items-start justify-between gap-1">
        <Link href={productPath(p.id)} tabIndex={-1} className="block min-w-0">
          <span className={`display block leading-tight text-elfia-ink group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4 ${compact ? "text-lg" : "text-xl"}`}>
            {shade}
          </span>
          <span className="mt-0.5 block text-[13px] text-elfia-muted">{collectionLabel(p)}</span>
          <span className="mt-1 block text-[15px] font-semibold text-elfia-deep">
            {fmtRM(p.price_cents)}
            {was && <s className="ml-1.5 text-[13px] font-normal text-elfia-muted">{fmtRM(was)}</s>}
          </span>
        </Link>
        <WishHeart id={p.id} plain className="-mt-3 -mr-3 shrink-0" />
      </div>
      {buy && out && (
        <Link href={productPath(p.id)} className="mt-1 inline-flex min-h-11 items-center self-start text-sm font-semibold text-elfia-deep underline underline-offset-4">
          {t("Beritahu saya bila ada semula", "Tell me when it's back")}
        </Link>
      )}
    </div>
  );
}

/** The bag with a plus in it: "put this in my bag", without opening it. */
const BagPlus = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 8h14l1 12.5H4zM8.5 8V7a3.5 3.5 0 0 1 7 0v1M12 11.5v5.5M9.25 14.25h5.5" />
  </svg>
);

/* ---------- the facts a buyer looks for (v1.51.0) ----------
   Delivery, payment and returns in one place, for the home, product and cart
   pages. Every line repeats a term from /shipping or /refund, or a figure from
   the shop's live settings. If a term changes there, change it here. */
export function BuyingFacts({ config, className = "" }: { config: StoreConfig | null; className?: string }) {
  const { t } = useLang();
  const free = config ? fmtRM(config.free_above_cents) : "", fee = config ? fmtRM(config.shipping_cents) : "";
  /* v1.67.0 — until the settings arrive, and in the page a search engine reads,
     say what is true of this shop: it is paid through Bayarcash. It used to say
     "Pay by bank transfer". That is only for when the shop answers that online
     payment is off. */
  const online = config?.gateway ?? true;
  const qr = !config || config.gateway_methods?.includes("duitnow_qr");
  const facts: { icon: IconName; title: string; note: string; href: string; link: string }[] = [
    { icon: "truck", title: t("Dihantar ke seluruh Malaysia", "Delivered across Malaysia"),
      note: t(`${config ? `${fee} ke semua negeri termasuk Sabah dan Sarawak, atau percuma dari ${free}. ` : ""}Dibungkus dalam 1–2 hari bekerja, kemudian biasanya 2–5 hari bekerja dengan kurier.`,
        `${config ? `${fee} to every state, Sabah and Sarawak included, or free from ${free}. ` : ""}Packed in 1–2 working days, then usually 2–5 working days by courier.`),
      href: "/shipping", link: t("Penghantaran", "Shipping") },
    { icon: "shield", title: online ? t("Bayaran dalam talian yang selamat", "Secure online payment") : t("Bayar dengan pindahan bank", "Pay by bank transfer"),
      note: online
        ? t(`${qr ? "FPX, DuitNow QR atau Boost PayFlex, di" : "FPX dibuka di"} halaman selamat Bayarcash, jadi ELFIA tidak pernah melihat kata laluan bank anda.`,
          `${qr ? "FPX, DuitNow QR or Boost PayFlex, on" : "FPX opens on"} Bayarcash's secure page, so ELFIA never sees your bank password.`)
        : t("Buat pindahan selepas memesan, kemudian muat naik resit anda.", "Transfer after you order, then upload your receipt."),
      href: "/terms", link: t("Terma", "Terms") },
    { icon: "box", title: t("Barang salah atau rosak?", "Wrong or damaged item?"),
      note: t("WhatsApp kami gambarnya dalam masa 3 hari selepas diterima. Kami ganti atau pulangkan wang sepenuhnya.", "WhatsApp us a photo within 3 days of delivery. We replace it or refund it in full."),
      href: "/refund", link: t("Bayaran balik", "Refunds") },
  ];
  return (
    <ul className={`grid grid-cols-1 gap-x-10 gap-y-5 ${className}`}>
      {facts.map((f) => (
        <li key={f.href} className="flex gap-3">
          <Icon name={f.icon} size={22} className="mt-0.5 shrink-0 text-elfia-rose" />
          <span className="min-w-0">
            <span className="block text-[15px] font-semibold text-elfia-ink">{f.title}</span>
            <span className="mt-0.5 block text-sm leading-relaxed text-elfia-body">
              {f.note} <Link href={f.href} className="underline underline-offset-2 hover:text-elfia-deep">{f.link}</Link>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- layout furniture ---------- */

export function SectionHeader({ title, href, hint }: { title: string; href?: string; hint?: string }) {
  const { t } = useLang();
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-elfia-ink">{title}</h2>
        {hint && <p className="mt-1.5 text-[15px] text-elfia-body">{hint}</p>}
      </div>
      {href && (
        <Link href={href} className="flex min-h-11 shrink-0 items-center gap-0.5 text-sm font-semibold text-elfia-deep hover:underline">
          {t("Lihat semua", "View all")} <Icon name="chevron" size={14} strokeWidth={2} />
        </Link>
      )}
    </div>
  );
}

/** A soft pink pad with an icon — the Quick Access / Member Benefits row. */
export function IconTile({ icon, label, note, href, badge }: {
  icon: IconName; label: string; note?: string; href: string; badge?: number;
}) {
  return (
    <Link href={href} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3.5 text-center ring-1 ring-elfia-line transition-colors hover:ring-elfia-rose">
      <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
        <Icon name={icon} size={19} />
        {badge !== undefined && badge > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-elfia-deep px-1 text-[10px] font-bold text-white">
            {badge > 9 ? "9+" : badge}
          </span>
        )}
      </span>
      <span className="text-[11px] leading-tight font-medium text-elfia-ink">{label}</span>
      {note && <span className="text-[10px] leading-tight text-elfia-muted">{note}</span>}
    </Link>
  );
}

export function EmptyState({ icon, title, note, cta }: {
  icon: IconName; title: string; note: string; cta?: { href: string; label: string };
}) {
  return (
    <div className="rounded-2xl border border-elfia-line bg-white px-6 py-12 text-center">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-elfia-mauve text-elfia-deep">
        <Icon name={icon} size={26} />
      </span>
      <p className="mt-4 font-semibold text-elfia-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-xs text-sm text-elfia-muted">{note}</p>
      {cta && (
        <Link href={cta.href} className="mt-5 inline-flex h-11 items-center justify-center bg-elfia-deep px-6 text-sm font-semibold text-white hover:bg-elfia-deeper">
          {cta.label}
        </Link>
      )}
    </div>
  );
}

/** The grey blocks shown while /api/v1/products is in flight. */
export function CardSkeleton({ n = 4 }: { n?: number }) {
  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[3/4] bg-elfia-blush/70" />
          <div className="mt-3 h-3 w-1/3 rounded bg-elfia-blush/70" />
          <div className="mt-2 h-3.5 w-2/3 rounded bg-elfia-blush/70" />
        </div>
      ))}
    </>
  );
}

/* ---------- v1.44.0: skeleton primitives ----------
   The CEO, 31-08-2026: "I want no loading without skeleton loading react …
   audit all the files to ensure that no loading leak without skeleton
   loading react either in web or mobile view apps."

   The audit found the word "Loading…" in ten places, one spinner, and nine
   of the twelve pages that fetch on mount drawing nothing — or an empty
   state — until the data arrived. CardSkeleton above was the one house
   skeleton; these are the rest of the set, in the same style (animate-pulse,
   bg-elfia-blush/70), so every page can draw the SHAPE of what is coming
   rather than a sentence about waiting. tests/skeleton-loading.mjs keeps it
   that way. */

/** A caller's `rounded-xl` or `space-y-3` REPLACES the default rather than
    fighting it: Tailwind resolves two radius classes by stylesheet order, not
    by which one was written last. */
function withDefaults(defaults: string, className: string): string {
  const own = className.split(/\s+/).filter(Boolean);
  const keep = defaults.split(/\s+/).filter((d) => {
    const stem = d.replace(/-.*$/, "");
    return !own.some((c) => c === stem || c.startsWith(`${stem}-`));
  });
  return [...keep, ...own].join(" ");
}

/** One pulsing block. Size and shape come from the caller. */
export function Skel({ className = "" }: { className?: string }) {
  return <div className={withDefaults("animate-pulse rounded bg-elfia-blush/70", className)} aria-hidden />;
}

/** A paragraph's worth of lines, the last one shorter, the way text ends. */
export function SkelText({ lines = 3, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={withDefaults("space-y-2", className)} aria-hidden>
      {Array.from({ length: lines }).map((_, i) => (
        <Skel key={i} className={`h-3 ${i === lines - 1 && lines > 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

/** List rows in the shape the order and account lists use: a thumbnail on
    the left, two lines of text, a status chip on the right. */
export function SkelRows({ rows = 4, className = "" }: { rows?: number; className?: string }) {
  return (
    <div className={withDefaults("space-y-2", className)} aria-hidden>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-2xl border border-elfia-line bg-white p-3">
          <Skel className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <Skel className="h-3.5 w-2/5" />
            <Skel className="mt-2 h-3 w-1/4" />
          </div>
          <Skel className="h-6 w-16 shrink-0 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** A whole page, for Suspense fallbacks and auth checks. The outer <main>
    carries the padding every content page uses (cart, shop, product,
    wishlist, collections), so the real page lands on the same edges. */
export function PageSkeleton({ title = true, width = "max-w-5xl" }: { title?: boolean; width?: string }) {
  return (
    <main className="px-4 py-4 sm:px-6 sm:py-8" aria-busy="true">
      <div className={`mx-auto w-full ${width}`}>
        {title && (
          <>
            <Skel className="h-7 w-48 sm:h-8" />
            <Skel className="mt-2 h-3 w-24" />
          </>
        )}
        <SkelText lines={2} className="mt-6 max-w-md" />
        <SkelRows rows={3} className="mt-6" />
      </div>
    </main>
  );
}

/* ---------- order status ----------
   One vocabulary for the badge on the dashboard, the tabs, and the order
   page, so a customer never sees an order called two different things. */

export const STATUS_LABEL: Record<string, Bi> = {
  pending_payment: { ms: "Menunggu bayaran", en: "Awaiting payment" },
  payment_review: { ms: "Menyemak resit", en: "Checking receipt" },
  paid: { ms: "Dibayar — dibungkus", en: "Paid — packing" },
  shipped: { ms: "Dihantar", en: "Shipped" },
  completed: { ms: "Diterima", en: "Delivered" },
  cancelled: { ms: "Dibatalkan", en: "Cancelled" },
};

export const STATUS_STYLE: Record<string, string> = {
  pending_payment: "bg-amber-100 text-amber-900",
  payment_review: "bg-orange-100 text-orange-900",
  paid: "bg-emerald-100 text-emerald-900",
  shipped: "bg-sky-100 text-sky-900",
  completed: "bg-elfia-blush text-elfia-deep",
  cancelled: "bg-rose-100 text-rose-800",
};

export function StatusPill({ status }: { status: string }) {
  const { t } = useLang();
  const label = STATUS_LABEL[status];
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_STYLE[status] ?? "bg-elfia-blush text-elfia-body"}`}>
      {label ? t(label) : status}
    </span>
  );
}

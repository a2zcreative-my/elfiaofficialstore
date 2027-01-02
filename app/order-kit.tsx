"use client";

/**
 * The order, as one kit — v1.65.0.
 *
 * The owner showed a food stall's ordering page (tap a dish, watch it drop
 * into a box, open "your order", pay from a receipt) and asked for ELFIA's
 * order to work like that "but not really look like this. Identity must ELFIA
 * itself", with add-ons, "so that I can generate further selling".
 *
 * So the mechanics are borrowed and nothing else is. What ELFIA already
 * prints does the drawing:
 *
 *   - a shade is the catalogue's circle with the model in it (Swatch);
 *   - the box is ELFIA's own, the logo on its front (OrderBox);
 *   - the order on the way to checkout is a pile of folded scarves, each in
 *     its own colour, with its name on a tag (Stack);
 *   - the receipt is a paper one, torn top and bottom (Receipt).
 *
 * Everything here reads and writes the one cart in lib/config.ts. No price is
 * decided here: the Worker prices every line again when the order is placed.
 */
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";

import {
  CART_EVENT, CART_MAX_LINES, STORE, addOnsOf, comparePrice, fmtRM, isAddOn, isSoldOut, lowStock, maxQty, readCart,
  setCartQty, shadesOf, sortProducts, splitName, writeCart,
  type CartLine, type Product, type StoreConfig,
} from "@/lib/config";
import { productPath } from "@/lib/known";
import LOOKS from "@/lib/looks.json";
import type { Say } from "@/lib/lang";
import { LOOK_WIDTH, lookOf, type Look } from "@/lib/look";
import { shadeCard, type ToneWord } from "@/lib/shade-card";

import { useLang } from "./lang";
import { Icon, Photo, Skel, measure, thumbSrc } from "./ui";

/* ---------- the cart, live ---------- */

/** The cart's lines, kept in step with every other part of the page that
    changes them, and with other tabs. `ready` is false until the device has
    been read, so nothing calls a full cart empty for a moment. */
export function useCart(): { lines: CartLine[]; ready: boolean } {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const sync = () => setLines(readCart());
    sync();
    setReady(true);
    window.addEventListener(CART_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => { window.removeEventListener(CART_EVENT, sync); window.removeEventListener("storage", sync); };
  }, []);
  return { lines, ready };
}

export interface OrderRow { line: CartLine; product: Product }

export interface Order {
  rows: OrderRow[];
  pieces: number;
  subtotal: number;
  /** null until the shop's delivery charge is known. */
  shipping: number | null;
  /** How far the order is from free delivery; 0 when it is free or there is no such offer. */
  toFree: number;
}

/** The cart joined to live prices. The sums match the Worker's: delivery is
    free from free_above_cents, otherwise shipping_cents. */
export function orderOf(lines: CartLine[], products: Product[], config: StoreConfig | null): Order {
  const rows = lines
    .map((line) => ({ line, product: products.find((p) => p.id === line.id) }))
    .filter((r): r is OrderRow => Boolean(r.product));
  const subtotal = rows.reduce((n, r) => n + r.product.price_cents * r.line.qty, 0);
  return {
    rows,
    pieces: rows.reduce((n, r) => n + r.line.qty, 0),
    subtotal,
    shipping: config ? (subtotal >= config.free_above_cents ? 0 : config.shipping_cents) : null,
    toFree: config && config.free_above_cents > 0 ? Math.max(0, config.free_above_cents - subtotal) : 0,
  };
}

/** One more of this product. Never past what is on the shelf, and never a
    21st different product: checkout would refuse either. */
export function addOne(p: Product): "added" | "max" | "full" {
  const cart = readCart();
  const have = cart.find((l) => l.id === p.id)?.qty ?? 0;
  if (have >= maxQty(p)) return "max";
  if (have === 0 && cart.length >= CART_MAX_LINES) return "full";
  setCartQty(p.id, have + 1);
  return "added";
}

const pieceWord = (n: number, t: Say): string => t(`${n} helai`, `${n} piece${n === 1 ? "" : "s"}`);

/* ---------- a shade, as the catalogue prints it ---------- */

/* How far the circle moves in on the scarf, and how much linen it leaves
   above her head, as parts of the circle's width. */
const SWATCH_ZOOM = 2.1;
const SWATCH_HEADROOM = 0.1;
/* v1.66.2 — the same with ELFIA printed above her: she stands a little further
   back and lower, so the name is read whole and never behind her head. */
const NAMED_ZOOM = 1.85;
const NAMED_HEADROOM = 0.245;

/** The model in the catalogue's circle, in close on the scarf. A photo that is
    not a cut-out (it has its own background) simply fills the circle. */
export function Swatch({ p, sizes = "130px", dim = false, plain = false, named = false, className = "" }: {
  p: Product; sizes?: string; dim?: boolean;
  /** No circle behind her: the cut-out alone, for the shade palette. */
  plain?: boolean;
  /** ELFIA on the circle behind her. For the big ones: it cannot be read in the
      small circle beside a line. */
  named?: boolean; className?: string;
}) {
  const k = p.image_key;
  const known = k ? (LOOKS as Record<string, Look>)[k] : undefined;
  const [found, setFound] = useState<{ k: string; look: Look | null } | null>(null);
  const look = known ?? (found && found.k === k ? found.look : null);
  const zoom = named ? NAMED_ZOOM : SWATCH_ZOOM, room = named ? NAMED_HEADROOM : SWATCH_HEADROOM;
  return (
    <span className={`relative block aspect-square overflow-hidden ${plain && k ? "" : "rounded-full bg-elfia-mauve"} ${className}`}>
      {/* A photo with its own background fills the circle and covers this. */}
      {named && look && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src="/logo.png" alt="" className="absolute top-[8.5%] left-1/2 h-auto w-[50%] -translate-x-1/2 opacity-60" />
      )}
      {k ? (
        <span className={look ? "absolute top-0 left-0 block w-full origin-top-left" : "absolute inset-0 block"}
          style={look ? {
            transform: `translate(${((0.5 - look.x * zoom) * 100).toFixed(2)}%, ${(((room - zoom * look.top) / look.tall) * 100).toFixed(2)}%) scale(${zoom})`,
          } : undefined}>
          <Photo k={k} alt="" sizes={sizes}
            className={`${look ? "block h-auto w-full" : "h-full w-full object-cover object-top"} ${dim ? "opacity-45" : ""}`}
            onLoad={known ? undefined : (img) => setFound({ k, look: measure(img) })} />
        </span>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-elfia-deep">
          <Icon name={isAddOn(p) ? "gift" : "spark"} size={22} />
        </span>
      )}
    </span>
  );
}

/* ---------- the colour of a shade ----------
   The pile at checkout is folded in each scarf's own colour, the one on the
   shade card (lib/shade-card.ts). A shade that is not on the card has its
   colour read from the photo, which is what this does: the portal's photos are cut out, so the first solid
   pixels from the top are the scarf, and the rows just under them are plain
   cloth. A photo that is not a cut-out gives no colour and
   the pile falls back to the catalogue's mauve. Read once per photo. */
const tones = new Map<string, string | null>();
const toneJobs = new Map<string, Promise<string | null>>();

function readTone(k: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const w = LOOK_WIDTH, h = Math.round((w * img.naturalHeight) / img.naturalWidth);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        const pen = c.getContext("2d", { willReadFrequently: true })!;
        pen.drawImage(img, 0, 0, w, h);
        const px = pen.getImageData(0, 0, w, h).data;
        const look = (LOOKS as Record<string, Look>)[k] ?? lookOf(px, w, h);
        if (!look) { resolve(null); return; }
        /* The crown: a few rows just under the top of the scarf, the middle
           half of each. Tried on all 22 shades against three other places
           (lower on the head, its sides, the drape at the chest): this is
           the one that is never her skin, her hair or her blouse. */
        const top = Math.round(look.top * w);
        let r = 0, g = 0, b = 0, n = 0;
        for (let y = top + 3; y <= top + 9; y++) {
          let first = -1, last = -1;
          for (let x = 0; x < w; x++) if ((px[(y * w + x) * 4 + 3] ?? 0) > 200) { if (first < 0) first = x; last = x; }
          if (first < 0) continue;
          const edge = (last - first) / 4;
          for (let x = Math.round(first + edge); x <= Math.round(last - edge); x++) {
            const i = (y * w + x) * 4;
            if ((px[i + 3] ?? 0) > 200) { r += px[i]!; g += px[i + 1]!; b += px[i + 2]!; n++; }
          }
        }
        resolve(n > 20 ? `rgb(${Math.round(r / n)} ${Math.round(g / n)} ${Math.round(b / n)})` : null);
      } catch { resolve(null); }
    };
    img.src = thumbSrc(k);
  });
}

/** The colour read from a photo; null until it is read, and for a photo that
    gives none. */
function useTone(k: string | null): string | null {
  const [tone, setTone] = useState<string | null>(k ? tones.get(k) ?? null : null);
  useEffect(() => {
    if (!k) { setTone(null); return; }
    if (tones.has(k)) { setTone(tones.get(k) ?? null); return; }
    let live = true;
    let job = toneJobs.get(k);
    if (!job) { job = readTone(k); toneJobs.set(k, job); }
    void job.then((t) => { tones.set(k, t); if (live) setTone(t); });
    return () => { live = false; };
  }, [k]);
  return tone;
}

/** A shade's cloth: its colour and two words for it. From the shade card, or,
    for a shade that is not on it yet, worked out from the photo. */
export function useCloth(p: Product): { tone: string | null; word: ToneWord | null } {
  const card = shadeCard(splitName(p.name).shade);
  const read = useTone(card || isAddOn(p) ? null : p.image_key);
  if (card) return card;
  return { tone: read, word: read ? toneName(read) : null };
}

/** A colour in two words, the way a shade card says it: how light it is, then
    its family. */
function toneName(tone: string): ToneWord {
  const [r = 0, g = 0, b = 0] = (tone.match(/\d+/g) ?? []).map((n) => Number(n) / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d > 0) {
    h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  if (l < 0.13) return "True Black";
  if (sat < 0.1) return l < 0.35 ? "Deep Charcoal" : l < 0.62 ? "Stone Grey" : l < 0.84 ? "Soft Grey" : "Soft Ivory";
  if (h < 14 || h >= 345) return l < 0.36 ? "Wine Red" : l < 0.68 ? "Warm Rose" : "Petal Pink";
  if (h < 48) return l < 0.3 ? "Rich Chestnut" : l < 0.52 ? "Warm Brown" : l < 0.72 ? "Warm Tan" : sat < 0.35 ? "Light Beige" : "Soft Peach";
  if (h < 75) return l < 0.45 ? "Deep Olive" : l < 0.74 ? (sat < 0.3 ? "Sandy Neutral" : "Muted Olive") : "Warm Ivory";
  if (h < 160) return l < 0.36 ? "Deep Green" : l < 0.72 ? (sat < 0.3 ? "Muted Sage" : "Fresh Green") : "Pale Pistachio";
  if (h < 198) return l < 0.5 ? "Rich Teal" : l < 0.76 ? "Sage Mint" : "Pale Aqua";
  if (h < 252) return l < 0.3 ? "Deep Navy" : l < 0.52 ? "Slate Blue" : l < 0.74 ? "Muted Sky" : "Pale Periwinkle";
  if (h < 292) return l < 0.36 ? "Deep Violet" : l < 0.7 ? "Dusty Lilac" : "Soft Lilac";
  return l < 0.36 ? "Rich Plum" : l < 0.7 ? "Dusty Mauve" : "Soft Pink";
}

/* ---------- the ELFIA box ---------- */

/** The parcel a picked shade drops into, as the owner drew it: a linen box
    tied with ribbon. It gives a little each time something lands in it.
    `data-order-box` is where a flying shade lands (see fly, below). */
export function OrderBox({ pieces = 0, className = "" }: { pieces?: number; className?: string }) {
  return (
    <span data-order-box className={`relative block w-16 shrink-0 ${className}`} aria-hidden>
      <svg viewBox="0 0 128 92" className="block h-auto w-full">
        <ellipse cx="65" cy="80" rx="54" ry="8" fill="#330a0f" opacity="0.13" />
        {/* the box: its left side, its right side, the lid's edge, the lid */}
        <path d="M10 40 58 58v28L10 65Z" fill="#dccfc0" />
        <path d="M58 58 118 36v25L58 86Z" fill="#cdbdac" />
        <path d="M7 32 58 51v11L7 42Z" fill="#e9dfd2" />
        <path d="M58 51 121 28v10L58 62Z" fill="#d9cbbb" />
        <path d="M7 32 70 11l51 17-63 23Z" fill="#f6efe6" />
        {/* the ribbon, over the lid and down both sides */}
        <path d="m35 22.700 9-3 51.500 18-8.500 3.200Z" fill="#c9ab8f" />
        <path d="m28 40 8 3 62-22-9-3Z" fill="#d6bba1" />
        <path d="m28 40 8 3v33.500l-8-3.500Z" fill="#c2a386" />
        <path d="m87 41 8.500-3.200v33.200L87 74.500Z" fill="#b39377" />
        {/* the bow */}
        <path d="M63 31C52 15 38 16 40 24c1 6 13 8 23 7Z" fill="#dcc3aa" stroke="#b39377" strokeWidth="1" />
        <path d="M63 31c5-16 21-21 23-13 1 6-11 12-23 13Z" fill="#dcc3aa" stroke="#b39377" strokeWidth="1" />
        <path d="M61 31 50 43l7 1 7-12Zm4 0 13 8 1-6-12-4Z" fill="#cfb296" />
        <ellipse cx="63.500" cy="30.500" rx="4.500" ry="3.500" fill="#b99a7d" />
      </svg>
      {pieces > 0 && (
        <span key={pieces} className="animate-pop absolute -top-1 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-elfia-rose px-1 text-[11px] font-bold text-white">
          {pieces > 99 ? "99+" : pieces}
        </span>
      )}
    </span>
  );
}

/** A picked shade leaves its circle and lands in the box, as the owner drew it
    (v1.66.2): her picture, ringed in white, follows a dashed arc to the parcel,
    the order lights up, and a green "+1" points at the line it went to.

    Written straight to the page: all of it lives in one layer for about two
    seconds and React need not know about it. The order itself changes at the
    tap, not at the landing, so nothing waits for this. With "reduce motion" on,
    or no box in view, nothing flies. */
const FLIGHT = 780;
let landed: HTMLElement | null = null;

function fly(from: HTMLElement | null, id: number): void {
  if (!from || typeof from.animate !== "function") return;
  /* Inside the order sheet the box is behind the sheet: nothing to land in. */
  if (from.closest('[role="dialog"]')) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const to = [...document.querySelectorAll<HTMLElement>("[data-order-box]")].find((el) => el.getClientRects().length > 0);
  if (!to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const bx = b.left + b.width / 2, by = b.top + b.height * 0.4;
  /* One bend. It is level with the higher end or above it, so the arc rises
     first and comes to the box from the side (desktop) or from above (phone). */
  const cx = ax + (bx - ax) * 0.45, cy = Math.min(ay, by) - (by > ay ? 70 : 12);
  const at = (t: number): [number, number] => [
    (1 - t) ** 2 * ax + 2 * (1 - t) * t * cx + t * t * bx,
    (1 - t) ** 2 * ay + 2 * (1 - t) * t * cy + t * t * by,
  ];

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "pointer-events-none fixed inset-0 z-[60] overflow-hidden";
  document.body.appendChild(layer);

  /* The arc, from the edge of her circle to just short of the box. */
  const far = Math.hypot(bx - ax, by - ay);
  if (far > a.width) {
    const start = (a.width * 0.45) / far, end = 1 - (b.width * 0.75) / far;
    const dots = Array.from({ length: 33 }, (_, i) => at(start + ((end - start) * i) / 32).map((n) => n.toFixed(1)).join(" "));
    const [ex, ey] = at(end), [px, py] = at(end - 0.02);
    const turn = (Math.atan2(ey - py, ex - px) * 180) / Math.PI;
    layer.innerHTML = `<svg class="absolute inset-0 h-full w-full" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M${dots.join("L")}" stroke="#fff" stroke-opacity=".55" stroke-width="9" />
      <path d="M${dots.join("L")}" stroke="#b98aa4" stroke-width="2.5" stroke-dasharray="7 8" data-dash />
      <path d="M-8 -7 1 0-8 7" stroke="#b98aa4" stroke-width="2.5" transform="translate(${ex.toFixed(1)} ${ey.toFixed(1)}) rotate(${turn.toFixed(1)})" />
    </svg>`;
    layer.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { duration: FLIGHT + 180, fill: "both" });
    layer.querySelector("[data-dash]")?.animate([{ strokeDashoffset: 45 }, { strokeDashoffset: 0 }], { duration: FLIGHT + 180 });
  }

  /* Her picture. She shrinks as she leaves, holds, and tucks into the box. */
  const small = Math.max(0.16, (b.width * 0.5) / a.width);
  const mid = Math.max(small, Math.min(0.68, 84 / a.width));
  const size = (t: number) => (t < 0.4 ? 1 + (mid - 1) * (t / 0.4) : t < 0.75 ? mid : mid + (small - mid) * ((t - 0.75) / 0.25));
  const steps = Array.from({ length: 25 }, (_, i) => {
    const t = (1 - Math.cos((Math.PI * i) / 24)) / 2, [x, y] = at(t);
    return { transform: `translate(${(x - ax).toFixed(1)}px, ${(y - ay).toFixed(1)}px) scale(${size(t).toFixed(3)})`, opacity: t > 0.93 ? 0.4 : 1 };
  });
  const place = { position: "absolute", left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`, margin: "0", borderRadius: "50%" };
  /* The blur that follows her is one soft mauve disc, a moment behind. */
  const blur = document.createElement("span");
  Object.assign(blur.style, place, { background: "#cba9bc", filter: "blur(14px)", opacity: "0" });
  blur.animate(steps.map((s) => ({ ...s, opacity: 0.5 })), { duration: FLIGHT, delay: 70 });
  const ghost = from.cloneNode(true) as HTMLElement;
  Object.assign(ghost.style, place, { boxShadow: "0 0 0 5px #fff, 0 14px 26px rgb(51 10 15 / 0.22)" });
  layer.append(blur, ghost);

  const run = ghost.animate(steps, { duration: FLIGHT, fill: "forwards" });
  run.oncancel = () => layer.remove();
  run.onfinish = () => {
    ghost.remove();
    land(to, id, layer);
  };
}

/** The landing: the box gives, the order is ringed with light, "+1" shows. */
function land(box: HTMLElement, id: number, layer: HTMLElement): void {
  if (!box.isConnected) { layer.remove(); return; }
  box.animate([{ transform: "scale(1)" }, { transform: "scale(1.16)", offset: 0.35 }, { transform: "scale(0.97)", offset: 0.7 }, { transform: "scale(1)" }], { duration: 420, easing: "ease-out" });
  const b = box.getBoundingClientRect();
  const glow = document.createElement("span");
  const wide = b.width * 1.7;
  Object.assign(glow.style, {
    position: "absolute", left: `${b.left + (b.width - wide) / 2}px`, top: `${b.top + (b.height - wide) / 2}px`, width: `${wide}px`, height: `${wide}px`, borderRadius: "50%",
    border: "2px solid rgb(226 184 138 / 0.75)", boxShadow: "0 0 22px 6px rgb(240 205 160 / 0.6), inset 0 0 18px 2px rgb(240 205 160 / 0.45)",
  });
  glow.animate([{ transform: "scale(0.55)", opacity: 0 }, { transform: "scale(0.95)", opacity: 1, offset: 0.35 }, { transform: "scale(1.12)", opacity: 0 }], { duration: 800, easing: "ease-out", fill: "both" });
  layer.append(glow);

  /* On a computer the whole order lights up, and "+1" stands at the edge of it,
     level with the line it went to. On a phone it stands over the box. */
  const panel = box.closest("aside");
  const p = panel?.getBoundingClientRect();
  if (panel) {
    const ring = (alpha: number) => ({ outline: `3px solid rgb(255 255 255 / ${alpha})`, outlineOffset: "7px", borderRadius: "16px", boxShadow: `0 0 0 9px rgb(240 205 160 / ${alpha * 0.4})` });
    panel.animate([ring(0), { ...ring(1), offset: 0.25 }, { ...ring(1), offset: 0.55 }, ring(0)], { duration: 1200, easing: "ease-out" });
  }
  const line = panel?.querySelector<HTMLElement>(`[data-line="${id}"]`);
  const view = line?.closest<HTMLElement>("[data-lines]")?.getBoundingClientRect();
  const l = line?.getBoundingClientRect();
  const y = l && view ? Math.min(Math.max(l.top + 36, view.top + 20), view.bottom - 20) : b.top - 12;
  /* Tapped again before the last one went: one "+1" at a time. The whole layer
     goes, not only its pill: a removed element's animation never says it ended. */
  landed?.remove();
  landed = layer;
  const pill = document.createElement("span");
  pill.className = "absolute flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 py-1 pr-3 pl-1.5 text-sm font-bold text-elfia-ink shadow-md";
  Object.assign(pill.style, p && l ? { right: `${document.documentElement.clientWidth - p.left - 14}px`, top: `${y - 16}px` } : { left: `${b.left + b.width / 2 - 8}px`, top: `${b.top - 40}px` });
  pill.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#047857"/><path d="m7 12.500 3.500 3.500 6.500-7.500" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>+1';
  layer.append(pill);
  pill.animate([
    { opacity: 0, transform: "translateY(8px) scale(0.8)" }, { opacity: 1, transform: "none", offset: 0.15 },
    { opacity: 1, transform: "none", offset: 0.8 }, { opacity: 0, transform: "translateY(-6px)" },
  ], { duration: 1300, easing: "ease-out", fill: "both" });
  setTimeout(() => { layer.remove(); if (landed === layer) landed = null; }, 1350);
}

/* ---------- one shade on the shelf ---------- */

/** A shade you add by tapping it. The corner shows a plus, then how many are
    in the order; the minus beside it takes one back. The name opens the
    product page, for anyone who wants to read about it first. */
export function Tile({ p, qty, ground = "cream", price = true }: {
  p: Product; qty: number;
  /** False where the shelf's heading already gives the one price they all share. */
  price?: boolean;
  /** What the tile stands on, so the ring around its buttons disappears into it. */
  ground?: "cream" | "veil";
}) {
  const { t } = useLang();
  const { shade } = splitName(p.name);
  const out = isSoldOut(p);
  const was = comparePrice(p);
  const low = lowStock(p);
  const circle = useRef<HTMLSpanElement | null>(null);
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(""), 2600);
    return () => clearTimeout(timer);
  }, [said]);
  const add = () => {
    const result = addOne(p);
    if (result === "added") { fly(circle.current, p.id); setSaid(""); }
    else setSaid(result === "max" ? t(`Hanya ada ${maxQty(p)}`, `Only ${maxQty(p)} available`) : t(`Maksimum ${CART_MAX_LINES} jenis barang setiap pesanan`, `An order holds ${CART_MAX_LINES} different items`));
  };
  const ring = ground === "veil" ? "ring-elfia-veil" : "ring-elfia-cream";
  const dot = `absolute bottom-0 flex items-center justify-center rounded-full ring-[3px] ${ring} h-9 w-9 text-[15px]`;
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative w-full">
        <button type="button" onClick={add} disabled={out}
          aria-label={out ? t(`${shade}, habis dijual`, `${shade}, sold out`)
            : t(`Tambah ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} dalam pesanan anda` : ""}`, `Add ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} in your order` : ""}`)}
          className="block w-full rounded-full transition-transform active:scale-95 disabled:active:scale-100">
          <span ref={circle} className="block"><Swatch p={p} dim={out} named /></span>
          {!out && (
            <span key={qty} aria-hidden
              className={`${dot} right-0 font-bold ${qty ? "animate-pop bg-elfia-deep text-white" : "bg-white text-elfia-deep"}`}>
              {qty || <Plus />}
            </span>
          )}
        </button>
        {qty > 0 && (
          <button type="button" onClick={() => setCartQty(p.id, qty - 1)} aria-label={t(`Kurangkan satu ${shade}`, `One fewer ${shade}`)}
            className={`${dot} left-0 bg-white text-elfia-deep hover:bg-elfia-veil`}>
            <Minus />
          </button>
        )}
      </div>
      <Link href={productPath(p.id)} className="display mt-2 block text-base leading-tight text-elfia-ink hover:underline hover:decoration-1 hover:underline-offset-4 sm:text-lg">
        {shade}
      </Link>
      {price && (
        <span className="mt-0.5 text-[13px] font-semibold whitespace-nowrap text-elfia-deep">
          {fmtRM(p.price_cents)}
          {/* Under the price, not beside it: a tile is too narrow for both. */}
          {was && <s className="block font-normal text-elfia-muted">{fmtRM(was)}</s>}
        </span>
      )}
      {out ? <span className="text-xs text-elfia-muted">{t("Habis dijual", "Sold out")}</span>
        : low && !said ? <span className="text-xs text-elfia-rose">{t(`Tinggal ${low}`, `${low} left`)}</span> : null}
      <span role="status" className="text-xs font-medium text-red-700">{said}</span>
    </div>
  );
}

const Plus = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" />
  </svg>
);
const Minus = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
    <path d="M5 12h14" />
  </svg>
);

/** The arrow on a button that leads to the next page. */
export const ArrowRight = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);
export { Plus as PlusIcon };

/* ---------- the lines of an order ---------- */

function Stepper({ qty, max, name, onChange }: { qty: number; max: number; name: string; onChange: (qty: number) => void }) {
  const { t } = useLang();
  return (
    <span className="inline-flex shrink-0 items-center overflow-hidden rounded-[10px] border border-elfia-line bg-white text-elfia-deep @md:rounded-full">
      <button type="button" aria-label={t(`Kurangkan satu ${name}`, `One fewer ${name}`)} onClick={() => onChange(qty - 1)}
        className="flex h-10 w-9 items-center justify-center hover:bg-elfia-veil"><Minus /></button>
      <span className="w-6 text-center text-sm font-semibold text-elfia-ink tabular-nums">{qty}</span>
      <button type="button" aria-label={t(`Tambah satu ${name}`, `One more ${name}`)} onClick={() => onChange(Math.min(max, qty + 1))} disabled={qty >= max}
        className="flex h-10 w-9 items-center justify-center hover:bg-elfia-veil disabled:opacity-30"><Plus /></button>
    </span>
  );
}

/** Every line of the order: the shade, how many, what they come to, and a way
    to take it out. Used by the order sheet and by the receipt at checkout.

    Where there is room (the receipt on a computer) a line is one row, as the
    owner drew it: shade and price each, the count, then the line's total with
    the bin under it. Where there is not (a phone, the order panel) the count
    the price each and the bin drop to a second row. The list measures itself, not the
    screen, so the same lines fit wherever they are put. */
export function OrderLines({ rows }: { rows: OrderRow[] }) {
  const { t } = useLang();
  return (
    <ul className="@container divide-y divide-elfia-line">
      {rows.map(({ line, product }) => {
        const { shade } = splitName(product.name);
        const max = maxQty(product);
        const each = t(`${fmtRM(product.price_cents)}/${isAddOn(product) ? "unit" : "helai"}`, `${fmtRM(product.price_cents)} each`);
        return (
          <li key={line.id} data-line={line.id}
            className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3.5 @md:grid-cols-[2.75rem_minmax(0,1fr)_auto_minmax(4.75rem,auto)] @md:gap-x-4 @md:gap-y-0">
            <Link href={productPath(product.id)} aria-label={shade}
              className="col-start-1 row-span-2 row-start-1 self-start @md:self-center">
              <Swatch p={product} sizes="60px" />
            </Link>
            <div className="col-start-2 row-start-1 min-w-0 @md:row-span-2">
              <span className="display block text-lg leading-tight text-elfia-ink">{shade}</span>
              <span className="mt-0.5 hidden text-xs text-elfia-muted @md:block">{each}</span>
              {line.qty > max && (
                <span className="mt-1 block text-xs font-medium text-red-700">{t(`Hanya ada ${max}. Sila kurangkan kuantiti.`, `Only ${max} available. Please reduce the quantity.`)}</span>
              )}
            </div>
            <span className="col-start-3 row-start-1 self-start text-right text-[15px] font-semibold text-elfia-ink tabular-nums @md:col-start-4 @md:self-end">
              {fmtRM(product.price_cents * line.qty)}
            </span>
            <span className="col-start-2 row-start-2 flex items-center gap-3 @md:col-start-3 @md:row-span-2 @md:row-start-1">
              <Stepper qty={line.qty} max={max} name={shade} onChange={(q) => setCartQty(line.id, q)} />
              <span className="text-xs whitespace-nowrap text-elfia-muted @md:hidden">{each}</span>
            </span>
            <button type="button" aria-label={t(`Buang ${shade}`, `Remove ${shade}`)} onClick={() => setCartQty(line.id, 0)}
              className="col-start-3 row-start-2 -mr-2 flex h-10 w-10 items-center justify-center justify-self-end text-elfia-muted hover:text-elfia-deep @md:col-start-4 @md:-mr-1.5 @md:h-7 @md:w-7 @md:self-start">
              <Icon name="bin" size={17} />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Line skeletons in the shape of OrderLines, one per line the device holds. */
export function OrderLinesSkeleton({ n }: { n: number }) {
  return (
    <div className="divide-y divide-elfia-line" aria-busy="true">
      {Array.from({ length: Math.max(1, n) }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 py-3.5">
          <Skel className="h-11 w-11 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <Skel className="h-5 w-2/5" />
            <Skel className="mt-1.5 h-3 w-20" />
          </div>
          <Skel className="h-10 w-24 rounded-full" />
        </div>
      ))}
    </div>
  );
}

/** "Remove all", which asks once more before it does: the cart is the only
    copy of the order until it is placed. */
export function RemoveAll() {
  const { t } = useLang();
  const [sure, setSure] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const timer = setTimeout(() => setSure(false), 4000);
    return () => clearTimeout(timer);
  }, [sure]);
  return (
    <button type="button" onClick={() => { if (sure) { writeCart([]); setSure(false); } else setSure(true); }}
      className={`min-h-11 text-sm font-semibold underline underline-offset-4 ${sure ? "text-red-700" : "text-elfia-deep"}`}>
      {sure ? t("Tekan lagi untuk buang semua", "Tap again to remove everything") : t("Buang semua", "Remove all")}
    </button>
  );
}

/* ---------- add-ons: one more thing, one tap away ---------- */

/** What is offered beside an order.
 *
 *  First, the shop's add-ons: products whose Collection in the portal is
 *  Add-on (lib/config.ts, isAddOn). Where the shop has none yet, and the page
 *  asks for it with `suggest`, other shades are offered in their place, led by
 *  the cheapest one that would make delivery free. That is the one suggestion
 *  that saves the customer money, so it goes first.
 *
 *  The list is settled once per visit to the page, so a shade does not jump
 *  out of the row the moment it is tapped: it stays, with its count on it. */
export function AddOns({ products, lines, toFree, suggest = false, compact = false, className = "" }: {
  products: Product[]; lines: CartLine[]; toFree: number; suggest?: boolean;
  /** One row of small buttons, a photo and "+ RM 5.00" each, as the owner drew
      it for the receipt. Without it, a row of photos with the price on each. */
  compact?: boolean; className?: string;
}) {
  const { t } = useLang();
  const [ids, setIds] = useState<number[] | null>(null);
  const [kind, setKind] = useState<"extra" | "shade">("extra");
  useEffect(() => {
    if (ids !== null || products.length === 0) return;
    const extras = addOnsOf(products);
    if (extras.length > 0) { setKind("extra"); setIds(extras.slice(0, 8).map((p) => p.id)); return; }
    if (!suggest) { setIds([]); return; }
    const held = new Set(readCart().map((l) => l.id));
    const rest = sortProducts(shadesOf(products).filter((p) => !isSoldOut(p) && !held.has(p.id)), "featured");
    const closers = toFree > 0 ? rest.filter((p) => p.price_cents >= toFree).sort((a, b) => a.price_cents - b.price_cents) : [];
    setKind("shade");
    setIds([...closers, ...rest.filter((p) => !closers.includes(p))].slice(0, 6).map((p) => p.id));
  }, [ids, products, suggest, toFree]);

  const all = (ids ?? []).map((id) => products.find((p) => p.id === id)).filter((p): p is Product => Boolean(p));
  /* The row holds what fits beside its title: every add-on up to six, or
     three shades. The shelf on Quick order has the rest. */
  const offer = compact ? all.slice(0, kind === "extra" ? 6 : 3) : all;
  if (offer.length === 0) return null;
  const qtyOf = (id: number) => lines.find((l) => l.id === id)?.qty ?? 0;
  /* The line under the title: the nearest thing to free delivery, when there is one. */
  const closer = toFree > 0 ? offer.filter((p) => p.price_cents >= toFree && qtyOf(p.id) === 0)
    .sort((a, b) => a.price_cents - b.price_cents)[0] : undefined;
  const title = kind === "extra" ? t("Tambah sedikit lagi", "Add a little extra") : t("Tambah warna lain", "Add another shade");
  const region = kind === "extra" ? t("Tambahan", "Add-ons") : t("Warna lain", "More shades");
  const note = closer ? t(`Tambah ${splitName(closer.name).shade} dan penghantaran jadi percuma.`, `Add ${splitName(closer.name).shade} and delivery is free.`)
    : kind === "extra" ? t("Dihantar dalam bungkusan yang sama.", "It goes in the same parcel.") : t("Bungkusan sama, penghantaran sama.", "Same parcel, same delivery.");
  if (compact) {
    return (
      <section className={`flex flex-wrap items-start justify-between gap-x-4 gap-y-3 ${className}`} aria-label={region}>
        <div className="min-w-0">
          <h3 className="display text-lg leading-tight text-elfia-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-elfia-muted">{note}</p>
        </div>
        <div className="flex max-w-full flex-wrap gap-x-1.5 gap-y-2.5 sm:gap-x-2">
          {offer.map((p) => <Chip key={p.id} p={p} qty={qtyOf(p.id)} />)}
        </div>
      </section>
    );
  }
  return (
    <section className={className} aria-label={region}>
      <h3 className="display text-xl leading-tight text-elfia-ink">{title}</h3>
      <p className="mt-0.5 text-[13px] text-elfia-body">{note}</p>
      <div className="mt-3 flex gap-3.5 overflow-x-auto px-1 pt-2 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {offer.map((p) => <Extra key={p.id} p={p} qty={qtyOf(p.id)} />)}
      </div>
    </section>
  );
}

/** What one tap on an offer does, and what to say when it cannot be added. */
function useOffer(p: Product): { add: () => void; said: string } {
  const { t } = useLang();
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const timer = setTimeout(() => setSaid(""), 2600);
    return () => clearTimeout(timer);
  }, [said]);
  const add = () => {
    const result = addOne(p);
    setSaid(result === "added" ? "" : result === "max" ? t(`Hanya ada ${maxQty(p)}`, `Only ${maxQty(p)} available`) : t(`Maksimum ${CART_MAX_LINES} jenis barang setiap pesanan`, `An order holds ${CART_MAX_LINES} different items`));
  };
  return { add, said };
}

/** One thing to add, as the owner drew it beside the order: its photo in the
    circle, what it adds to the total on a label across the foot of it, its
    name underneath. Tapped, the circle carries how many are in the order. */
function Extra({ p, qty }: { p: Product; qty: number }) {
  const { t } = useLang();
  const { shade } = splitName(p.name);
  const was = comparePrice(p);
  const low = lowStock(p);
  const { add, said } = useOffer(p);
  return (
    <div className="flex w-[6.25rem] shrink-0 flex-col items-center text-center">
      <button type="button" onClick={add}
        aria-label={t(`Tambah ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} dalam pesanan anda` : ""}`, `Add ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} in your order` : ""}`)}
        className="relative block w-full pb-3 transition-transform active:scale-95">
        <span className="mx-auto block w-[88%]"><Swatch p={p} sizes="120px" /></span>
        <span className="absolute bottom-0 left-1/2 flex -translate-x-1/2 flex-col items-center rounded-full bg-white px-2.5 py-1 text-xs leading-tight font-semibold whitespace-nowrap text-elfia-deep shadow-[0_1px_5px_rgb(51_10_15/0.22)]">
          + {fmtRM(p.price_cents)}
          {was && <s className="text-[10px] font-normal text-elfia-muted">{fmtRM(was)}</s>}
        </span>
        {qty > 0 && (
          <span key={qty} aria-hidden className="animate-pop absolute top-0 right-1 flex h-6 min-w-6 items-center justify-center rounded-full bg-elfia-deep px-1 text-xs font-bold text-white">
            {qty}
          </span>
        )}
      </button>
      <Link href={productPath(p.id)} className="mt-1.5 block text-[13px] leading-tight text-elfia-ink hover:underline hover:underline-offset-4">{shade}</Link>
      {low && !said ? <span className="mt-1 bg-elfia-blush px-1.5 py-0.5 text-[11px] leading-tight text-elfia-body">{t(`Tinggal ${low}`, `${low} left`)}</span> : null}
      <span role="status" className="text-[11px] leading-tight font-medium text-red-700">{said}</span>
    </div>
  );
}

/** One thing to add, as a small button: its photo and what it adds to the
    total, its name under it. Tapped, it shows how many are in the order; the
    line it makes on the receipt is where one is taken back out. */
function Chip({ p, qty }: { p: Product; qty: number }) {
  const { t } = useLang();
  const { shade } = splitName(p.name);
  const { add, said } = useOffer(p);
  return (
    <span className="flex flex-col items-center">
      <button type="button" onClick={add}
        aria-label={t(`Tambah ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} dalam pesanan anda` : ""}`, `Add ${shade}, ${fmtRM(p.price_cents)}${qty ? `. ${qty} in your order` : ""}`)}
        className={`relative inline-flex h-9 items-center gap-1 rounded-full border bg-white py-0.5 pr-2 pl-0.5 text-[11.5px] font-semibold sm:gap-1.5 sm:pr-2.5 sm:pl-1 sm:text-xs whitespace-nowrap text-elfia-deep transition-colors active:scale-95 ${qty ? "border-elfia-deep" : "border-elfia-line hover:border-elfia-rose"}`}>
        <span className="block w-7 shrink-0"><Swatch p={p} sizes="40px" /></span>
        + {fmtRM(p.price_cents)}
        {qty > 0 && (
          <span key={qty} aria-hidden className="animate-pop absolute -top-1.5 -right-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-elfia-deep px-1 text-[10px] font-bold text-white">
            {qty}
          </span>
        )}
      </button>
      <span role="status" className={`mt-1 block max-w-24 truncate text-center text-[11px] leading-tight ${said ? "font-medium text-red-700" : "text-elfia-muted"}`}>
        {said || shade}
      </span>
    </span>
  );
}

/* ---------- what it comes to ---------- */

/** The free-delivery line that opens the receipt: how far the order is from
    it, then, in green, that it has been reached. Nothing where the shop has
    no such offer. */
export function FreeDelivery({ order, config, priced, strip = false, className = "" }: {
  order: Order; config: StoreConfig | null; priced: boolean;
  /** One line from edge to edge, without the bar: the order panel's form. */
  strip?: boolean; className?: string;
}) {
  const { t } = useLang();
  if (!priced || !config) return <Skel className={`${strip ? "h-9" : "h-[3.25rem]"} w-full ${className}`} />;
  if (config.free_above_cents <= 0) return null;
  const met = order.toFree === 0;
  const pct = Math.min(100, Math.round((order.subtotal / config.free_above_cents) * 100));
  const words = order.pieces === 0 ? <span>{t(`Penghantaran percuma dari ${fmtRM(config.free_above_cents)}`, `Free delivery from ${fmtRM(config.free_above_cents)}`)}</span>
    : met ? <span>{t(`Penghantaran percuma! (cukup ${fmtRM(config.free_above_cents)})`, `Free Delivery Unlocked! (${fmtRM(config.free_above_cents)} met)`)}</span>
    : <span>{t(<>Tambah <span className="font-bold text-elfia-deep">{fmtRM(order.toFree)}</span> lagi untuk penghantaran percuma</>,
      <>Add <span className="font-bold text-elfia-deep">{fmtRM(order.toFree)}</span> more for free delivery</>)}</span>;
  const icon = <Icon name={met ? "check" : "truck"} size={16} strokeWidth={met ? 2.2 : undefined} className={`shrink-0 ${met ? "" : "text-elfia-rose"}`} />;
  if (strip) {
    return (
      <p role="status" className={`flex items-center justify-center gap-1.5 px-4 py-2 text-[13px] ${met ? "bg-emerald-100/70 font-medium text-emerald-800" : "bg-elfia-veil text-elfia-body"} ${className}`}>
        {icon}{words}
      </p>
    );
  }
  return (
    <div role="status" className={`px-3.5 py-2.5 ${met ? "bg-emerald-50" : "bg-elfia-veil"} ${className}`}>
      <p className={`flex items-center gap-1.5 text-sm ${met ? "font-medium text-emerald-800" : "text-elfia-body"}`}>
        {icon}{words}
      </p>
      <div className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${met ? "bg-emerald-200" : "bg-elfia-blush"}`}>
        <div className={`h-full rounded-full transition-all duration-500 ${met ? "bg-emerald-600" : "bg-elfia-deep"}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** The receipt's sums: subtotal, delivery, and the total under a rule. The
    distance to free delivery has been said at the top (FreeDelivery).
    Skeletons until the prices and the delivery charge are in. */
export function Totals({ order, config, priced }: { order: Order; config: StoreConfig | null; priced: boolean }) {
  const { t } = useLang();
  const { subtotal, shipping } = order;
  const known = priced && config !== null && shipping !== null;
  return (
    <div className="text-[15px] text-elfia-ink">
      <div className="flex items-center justify-between">
        <span>{t("Jumlah kecil:", "Subtotal:")}</span>
        {priced ? <span className="tabular-nums">{fmtRM(subtotal)}</span> : <Skel className="h-3.5 w-16" />}
      </div>
      <div className="mt-1.5 flex items-center justify-between">
        <span>{t("Penghantaran:", "Shipping:")}</span>
        {known ? <span className="tabular-nums">{shipping === 0 ? t("PERCUMA", "FREE") : fmtRM(shipping)}</span> : <Skel className="h-3.5 w-12" />}
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-elfia-line pt-3 text-[17px] font-bold">
        <span>{t("Jumlah:", "Total:")}</span>
        {known ? <span className="tabular-nums">{fmtRM(subtotal + shipping)}</span> : <Skel className="h-5 w-24" />}
      </div>
    </div>
  );
}

/* ---------- the order sheet (phone) ---------- */

/** "Your order", risen from the bottom of the screen. It holds the page still
    behind it, takes the keyboard while it is open, closes on Escape or a tap
    outside, and hands focus back to whatever opened it. */
export function Sheet({ open, onClose, title, note, footer, children }: {
  open: boolean; onClose: () => void; title: string; note?: string;
  /** Stays at the foot of the sheet while the order scrolls above it. */
  footer?: ReactNode; children: ReactNode;
}) {
  const { t } = useLang();
  const close = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const was = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = was;
      window.removeEventListener("keydown", onKey);
      before?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
      <div aria-hidden onClick={onClose} className="animate-reveal absolute inset-0 bg-elfia-ink/45" />
      <div className="animate-sheet absolute inset-x-0 bottom-0 mx-auto flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[1.5rem] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-elfia-line px-5 py-4">
          <p className="flex min-w-0 items-baseline gap-2">
            <span className="display text-[1.75rem] leading-none text-elfia-ink">{title}</span>
            {note && <span className="text-sm whitespace-nowrap text-elfia-muted">· {note}</span>}
          </p>
          <button ref={close} type="button" onClick={onClose}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-[10px] border border-elfia-line px-4 text-sm font-semibold text-elfia-ink hover:bg-elfia-veil">
            <Icon name="close" size={15} strokeWidth={2} />
            {t("Tutup", "Close")}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer && <div className="shrink-0">{footer}</div>}
      </div>
    </div>
  );
}

/* ---------- the pile: the order, folded ---------- */

/* Nothing in a real pile lines up. Each fold has its own width and sits a
   little off the one below, the same way every time. */
const WIDTHS = [100, 98.5, 99.5, 97.5, 99, 98, 100, 97.5, 99];
const SHIFTS = [0, -1, 1, -2, 2, 0, -1, 2, -2];
const PILE_MAX = 9;

/* One folded scarf, taken from the owner's own picture of the pile and made
   grey, in two views: one with another on top of it, and the one on top, whose
   upper face shows. Mid grey leaves the shade's colour as it is, darker is its
   shadow and lighter its shine ("hard-light"), so two small files fold every
   colour the shop will ever sell. The same file cuts the shape out. */
const CLOTH = {
  under: { src: "/cloth/fold.webp", ratio: "760 / 106", tag: "50%" },
  top: { src: "/cloth/fold-top.webp", ratio: "760 / 172", tag: "66%" },
};

function Fold({ p, i, top }: { p: Product; i: number; top: boolean }) {
  const { tone } = useCloth(p);
  const { shade } = splitName(p.name);
  const cloth = top ? CLOTH.top : CLOTH.under;
  const tag = (at: string) => (
    <span className="display absolute right-[6%] max-w-[64%] -translate-y-1/2 truncate px-2 py-1 text-[12.5px] leading-none text-elfia-ink shadow-[0_1px_2px_rgb(51_10_15/0.35)]"
      style={{ top: at, background: "linear-gradient(180deg, #efe8e2, #e2d8d1)" }}>
      {shade}
    </span>
  );
  if (isAddOn(p)) {
    /* An add-on rides on top as a small box of its own. */
    return (
      <div className="animate-drop relative border border-elfia-line bg-elfia-veil shadow-[0_2px_3px_-1px_rgb(51_10_15/0.3)]"
        style={{ width: "58%", height: 28, marginBottom: i ? -2 : 0 }}>
        <span className="absolute inset-y-0 left-[14%] w-2 bg-elfia-mauve" />
        {tag("50%")}
      </div>
    );
  }
  return (
    <div className="animate-drop relative" style={{ width: `${WIDTHS[i % WIDTHS.length]}%`, left: SHIFTS[i % SHIFTS.length], marginBottom: i ? -1 : 0 }}>
      <div className="drop-shadow-[0_2px_2px_rgb(51_10_15/0.35)]">
        <div style={{
          aspectRatio: cloth.ratio,
          backgroundColor: tone ?? "var(--color-elfia-mauve)", backgroundImage: `url(${cloth.src})`, backgroundSize: "100% 100%",
          backgroundBlendMode: "hard-light",
          WebkitMask: `url(${cloth.src}) 0 0 / 100% 100% no-repeat`, mask: `url(${cloth.src}) 0 0 / 100% 100% no-repeat`,
          transition: "background-color 0.4s",
        }} />
      </div>
      {tag(cloth.tag)}
    </div>
  );
}

/** The order as it will be packed: every piece folded, in its own colour, with
    its name on a tag, standing on the ELFIA box in front of the catalogue's
    circle. Decoration only: the receipt beside it says the same in words. */
export function Stack({ rows, className = "" }: { rows: OrderRow[]; className?: string }) {
  const { t } = useLang();
  /* Scarves at the bottom, add-ons on top; one fold per piece. */
  const pieces = [...rows.filter((r) => !isAddOn(r.product)), ...rows.filter((r) => isAddOn(r.product))]
    .flatMap((r) => Array.from({ length: r.line.qty }, (_, n) => ({ p: r.product, key: `${r.product.id}-${n}` })));
  const shown = pieces.slice(0, PILE_MAX);
  const more = pieces.length - shown.length;
  const topScarf = shown.filter((x) => !isAddOn(x.p)).length - 1;
  return (
    <div className={`relative mx-auto flex min-h-[19rem] w-full max-w-[22rem] flex-col items-center justify-end pt-6 ${className}`} aria-hidden>
      <span className="absolute bottom-3.5 left-1/2 w-[82%] -translate-x-1/2 rounded-full" style={{ aspectRatio: 1, background: "linear-gradient(180deg, #dcc0ce, #d3b6c5)" }} />
      <div className="relative z-10 -mb-[23px] flex w-[76%] flex-col-reverse items-center">
        {shown.map((x, i) => <Fold key={x.key} p={x.p} i={i} top={i === topScarf} />)}
        {more > 0 && (
          <span className="mb-1.5 bg-white px-2.5 py-1 text-xs font-semibold text-elfia-deep">{t(`+${more} lagi`, `+${more} more`)}</span>
        )}
      </div>
      {/* the box they go into: its top, seen from a little above, then its
          front with the name on it */}
      <div className="relative w-full drop-shadow-[0_10px_9px_rgb(51_10_15/0.28)]">
        <div className="h-[27px] w-full" style={{ clipPath: "polygon(8.500% 0, 91.500% 0, 100% 100%, 0 100%)", background: "linear-gradient(180deg, #54242f, #62303a)" }} />
        <div className="flex h-[30px] w-full items-center justify-center" style={{ background: "linear-gradient(180deg, #57212d, #471824)", boxShadow: "inset 0 1px 0 rgb(255 255 255 / 0.1)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="" className="h-[13px] w-auto brightness-0 invert" />
        </div>
      </div>
    </div>
  );
}

/* ---------- the receipt ---------- */

/** A paper receipt, torn top and bottom (.receipt in globals.css), under the
    ELFIA name. The shadow is on the wrapper: a mask cuts a shadow off too. */
export function Receipt({ children, className = "" }: { children: ReactNode; className?: string }) {
  const { t } = useLang();
  return (
    <div className={`receipt-wrap ${className}`}>
      <div className="receipt px-5 pt-9 pb-10 sm:px-8">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="ELFIA" className="mx-auto h-7 w-auto" />
          <p className="display mt-2 text-lg leading-none text-elfia-deep">{t(STORE.tagline)}</p>
        </div>
        {children}
      </div>
    </div>
  );
}

export { pieceWord };

/** v1.53.0 — how a photo sits on its card: the colour of the wall behind the
    model, and where her head is, so the card can move in close on the scarf.

    Both come from the photo itself. The portal's photos are cut out on a
    clear background, so the first solid pixels from the top are the scarf.
    scratch/make-photos.mjs works this out for the photos that ship with the
    site (lib/looks.json); for a photo added since, the browser does the same
    sum when the photo loads. Keep this file free of imports: Node runs it as
    it is. */
export type Look = {
  /** CSS colour of the wall. */ wall: string;
  /** Middle of the crop and top of the scarf, as parts of the photo's width. */ x: number; top: number;
  /** The photo's height divided by its width. */ tall: number;
};

/** The width to shrink a photo to before measuring it. */
export const LOOK_WIDTH = 270;

const linear = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** sRGB to OKLCH: lightness, colourfulness, hue. */
function oklch(rgb: number[]): [number, number, number] {
  const [r, g, b] = rgb.map(linear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

/** The scarf's own hue, light behind a dark scarf and deeper behind a pale
    one so the edge always shows. Near-white scarves get ELFIA's mauve. */
function wallFor([L, C, h]: [number, number, number]): string {
  const hue = Math.round(h);
  if (L > 0.86) return C < 0.02 ? "oklch(0.79 0.05 342)" : `oklch(0.8 0.06 ${hue})`;
  return `oklch(${L > 0.68 ? 0.9 : 0.85} ${Math.min(0.055, Math.max(0.022, C * 0.8)).toFixed(3)} ${hue})`;
}

/** RGBA pixels in, a Look out. Null when the photo is not a cut-out (it has
    its own background) and must be shown as it is. */
export function lookOf(px: ArrayLike<number>, w: number, h: number): Look | null {
  const alpha = (x: number, y: number) => px[(y * w + x) * 4 + 3] ?? 0;
  if (alpha(2, 2) > 30 || alpha(w - 3, 2) > 30) return null;
  const span = (y: number): [number, number, number] => {
    let first = -1, last = -1, n = 0;
    for (let x = 0; x < w; x++) if (alpha(x, y) > 200) { if (first < 0) first = x; last = x; n++; }
    return [first, last, n];
  };
  let top = 0;
  while (top < h && span(top)[2] < 6) top++;
  if (top > h * 0.6) return null;
  const middle = (y: number) => { const [a, b] = span(Math.min(h - 1, y)); return (a + b) / 2; };
  const head = (middle(top + 12) + middle(top + 18) + middle(top + 24)) / 3;
  const crown: number[][] = [[], [], []];
  for (let y = top + 3; y < top + 11; y++) for (let x = Math.round(head) - 8; x < head + 8; x++)
    if (alpha(x, y) > 240) for (let c = 0; c < 3; c++) crown[c]!.push(px[(y * w + x) * 4 + c]!);
  if (crown[0]!.length < 20) return null;
  const median = crown.map((v) => v.sort((a, b) => a - b)[v.length >> 1]!);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  /* Mostly the head, pulled a little to the middle so shoulders stay in. */
  return { wall: wallFor(oklch(median)), x: round((head / w) * 0.65 + 0.175), top: round(top / w), tall: round(h / w) };
}

/** The transform that brings the photo in close on a 3:4 card. The photo is
    pinned to the card's foot; percentages are of its own width and height. */
export function closeUp({ x, top, tall }: Look, zoom = 1.5, headroom = 0.09): string {
  const gap = 4 / 3 - tall;
  return `translate(${((0.5 - x * zoom) * 100).toFixed(2)}%, ${(((headroom - gap - zoom * top) / tall) * 100).toFixed(2)}%) scale(${zoom})`;
}

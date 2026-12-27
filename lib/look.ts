/** v1.53.0 — where the model's head is in a photo, so a card can move in close
    on the scarf.

    It comes from the photo itself. The portal's photos are cut out on a clear
    background, so the first solid pixels from the top are the scarf.
    scratch/make-photos.mjs works this out for the photos that ship with the
    site (lib/looks.json); for a photo added since, the browser does the same
    sum when the photo loads. Keep this file free of imports: Node runs it as
    it is. */
export type Look = {
  /** Middle of the crop and top of the scarf, as parts of the photo's width. */ x: number; top: number;
  /** The photo's height divided by its width. */ tall: number;
};

/** The width to shrink a photo to before measuring it. */
export const LOOK_WIDTH = 270;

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
  const round = (v: number) => Math.round(v * 1000) / 1000;
  /* Mostly the head, pulled a little to the middle so shoulders stay in. */
  return { x: round((head / w) * 0.65 + 0.175), top: round(top / w), tall: round(h / w) };
}

/** v1.54.1 — photos that need more room than the usual close-up, by photo so
    that a new upload starts from the standard crop again. Mocha: at 1.5 the
    card's foot cut through her hand and the shawl's hem. Below about 1.21 the
    photo no longer reaches the foot of the card. */
export const ZOOMS: Record<string, number> = {
  "products/18-1787808353189.png": 1.21,
};

/** The transform that brings the photo in close on a 3:4 card. The photo is
    pinned to the card's foot; percentages are of its own width and height. */
export function closeUp({ x, top, tall }: Look, zoom = 1.5, headroom = 0.09): string {
  const gap = 4 / 3 - tall;
  return `translate(${((0.5 - x * zoom) * 100).toFixed(2)}%, ${(((headroom - gap - zoom * top) / tall) * 100).toFixed(2)}%) scale(${zoom})`;
}

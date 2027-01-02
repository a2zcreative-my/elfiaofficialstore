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

/** v1.67.0 — the piece of a photo that shows the cloth and little else, for the
    close-up on the product page: its middle, as parts of the photo's width.
    Chosen by eye on each photo; a photo that is not here gets the fold below
    the chin, which is scarf on nearly all of them. */
export const CLOTH_AT: Record<string, [x: number, y: number]> = {
  "products/5-1787808414931.png": [0.52, 0.71], // LUMI LILAC
  "products/6-1787808416746.png": [0.52, 0.59], // LUMI MIDNIGHT
  "products/7-1787808367902.png": [0.49, 0.62], // LUMI BLUSH
  "products/8-1787808418580.png": [0.56, 0.57], // LUMI MAHOGANY
  "products/9-1787808370452.png": [0.50, 0.55], // LUMI AURORA
  "products/10-1787808421131.png": [0.44, 0.55], // LUMI LUXE
  "products/11-1787808374297.png": [0.40, 0.51], // LUMI CELANDO
  "products/12-1787808424389.png": [0.56, 0.60], // LUMI DUSTY OLIVE
  "products/13-1787808426245.png": [0.49, 0.59], // LUMI CHAMPAGNE SAND
  "products/14-1787808428383.png": [0.55, 0.57], // LUMI SKY
  "products/15-1787808347945.png": [0.53, 0.50], // BLACK
  "products/16-1787808349765.png": [0.52, 0.52], // KHAKI
  "products/17-1787808351400.png": [0.52, 0.55], // SILVER
  "products/18-1787808353189.png": [0.59, 0.63], // MOCHA
  "products/19-1787808354922.png": [0.52, 0.52], // DARK PURPLE
  "products/20-1787808356734.png": [0.62, 0.65], // LIME SOLERO
  "products/21-1787808358694.png": [0.47, 0.58], // CHAMPAGNE
  "products/22-1787808361548.png": [0.57, 0.51], // EMERALD GREEN
  "products/23-1787808409150.png": [0.38, 0.66], // MAROON
  "products/24-1787808363835.png": [0.50, 0.59], // ASH BLUE
  "products/25-1787808411133.png": [0.49, 0.51], // SOFT PINK
  "products/26-1787808365777.png": [0.54, 0.61], // DARK BROWN
};
export const clothAt = (k: string, look: Look): [number, number] => CLOTH_AT[k] ?? [look.x, look.top + 0.42];

/** The transform that brings the photo in close on a 3:4 card. The photo is
    pinned to the card's foot; percentages are of its own width and height. */
export function closeUp({ x, top, tall }: Look, zoom = 1.5, headroom = 0.09): string {
  const gap = 4 / 3 - tall;
  return `translate(${((0.5 - x * zoom) * 100).toFixed(2)}%, ${(((headroom - gap - zoom * top) / tall) * 100).toFixed(2)}%) scale(${zoom})`;
}

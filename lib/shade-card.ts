/**
 * The ELFIA shade card — v1.65.0.
 *
 * The owner's colour palette picture: every shade with the colour of its cloth
 * and two words for its tone. The colours below are read off that picture. The
 * palette on /catalog and the folded pile at checkout both use them.
 *
 * Three are not the picture's: LUMI CHAMPAGNE SAND, LIME SOLERO and KHAKI were
 * drawn in a different colour from their product photos, and the owner chose
 * the photos. Those are measured on the scarf in each photo.
 *
 * Keyed by the shade's name as the portal spells it, in capitals. A shade that
 * is not here (new in the portal, or renamed) still works: its colour and its
 * words are worked out from its photo (order-kit, useCloth). Add a line here to
 * choose them instead.
 */
export interface ShadeCard { tone: string; word: string }

const CARD: Record<string, ShadeCard> = {
  "LUMI LILAC": { tone: "#c9bcc9", word: "Soft Pastel" },
  "LUMI MIDNIGHT": { tone: "#2d374e", word: "Deep Navy" },
  "LUMI BLUSH": { tone: "#e7c2bc", word: "Warm Rose" },
  "LUMI MAHOGANY": { tone: "#633746", word: "Rich Plum" },
  "LUMI AURORA": { tone: "#c2adaf", word: "Dusty Mauve" },
  "LUMI LUXE": { tone: "#5a6b83", word: "Slate Blue" },
  "LUMI CELANDO": { tone: "#bcccc0", word: "Sage Mint" },
  "LUMI DUSTY OLIVE": { tone: "#a8a48a", word: "Muted Green" },
  "LUMI CHAMPAGNE SAND": { tone: "#b9bde0", word: "Soft Lavender" },
  "LUMI SKY": { tone: "#d1d8e8", word: "Pale Periwinkle" },
  "DARK BROWN": { tone: "#75462f", word: "Rich Chestnut" },
  "SOFT PINK": { tone: "#ebc0c1", word: "Petal Pink" },
  "ASH BLUE": { tone: "#90b3cb", word: "Muted Sky" },
  "MAROON": { tone: "#84313c", word: "Wine Red" },
  "EMERALD GREEN": { tone: "#277c7d", word: "Rich Teal" },
  "CHAMPAGNE": { tone: "#ede3d2", word: "Warm Ivory" },
  "LIME SOLERO": { tone: "#8eebe2", word: "Fresh Mint" },
  "DARK PURPLE": { tone: "#6a4a67", word: "Deep Violet" },
  "MOCHA": { tone: "#c39c80", word: "Warm Tan" },
  "SILVER": { tone: "#ced2d8", word: "Soft Grey" },
  "KHAKI": { tone: "#ebebe9", word: "Soft White" },
  "BLACK": { tone: "#212121", word: "True Ebony" },
};

export const shadeCard = (shade: string): ShadeCard | null =>
  CARD[shade.trim().replace(/\s+/g, " ").toUpperCase()] ?? null;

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
 * v1.67.0 — every shade was held against its photo again. Eight more did not say
 * what the photo shows, and now do: LUMI LILAC, LUMI BLUSH, LUMI MAHOGANY, LUMI
 * AURORA, LUMI DUSTY OLIVE, LUMI SKY, ASH BLUE and SILVER.
 *
 * Keyed by the shade's name as the portal spells it, in capitals. A shade that
 * is not here (new in the portal, or renamed) still works: its colour and its
 * words are worked out from its photo (order-kit, useCloth). Add a line here to
 * choose them instead.
 */
import type { Bi } from "./lang";

export interface ShadeCard { tone: string; word: ToneWord }

/** v1.66.1 — the two words in Bahasa Malaysia. The first group is the shade
    card's, the second is what order-kit calls a shade that is not on it. */
const TONES = {
  "Soft Pastel": "Pastel Lembut", "Deep Navy": "Navy Gelap", "Warm Rose": "Ros Hangat", "Rich Plum": "Plum Pekat",
  "Dusty Mauve": "Mauve Redup", "Slate Blue": "Biru Kelabu", "Sage Mint": "Mint Sage", "Muted Green": "Hijau Redup",
  "Soft Lavender": "Lavender Lembut", "Pale Periwinkle": "Periwinkle Muda", "Rich Chestnut": "Coklat Berangan",
  "Petal Pink": "Pink Kelopak", "Muted Sky": "Biru Langit Redup", "Wine Red": "Merah Wain", "Rich Teal": "Teal Pekat",
  "Warm Ivory": "Gading Hangat", "Fresh Mint": "Mint Segar", "Deep Violet": "Ungu Gelap", "Warm Tan": "Coklat Muda Hangat",
  "Soft Grey": "Kelabu Lembut", "Soft White": "Putih Lembut", "True Ebony": "Hitam Pekat",
  "Pale Lavender": "Lavender Pucat", "Olive Grey": "Kelabu Zaitun", "Bright Blue": "Biru Terang", "Icy Blue": "Biru Ais",
  "Soft Sky": "Biru Langit Lembut", "Blush Pink": "Pink Blush",

  "True Black": "Hitam Pekat", "Deep Charcoal": "Kelabu Arang", "Stone Grey": "Kelabu Batu", "Soft Ivory": "Gading Lembut",
  "Warm Brown": "Coklat Hangat", "Light Beige": "Beige Muda", "Soft Peach": "Pic Lembut", "Deep Olive": "Zaitun Gelap",
  "Sandy Neutral": "Warna Pasir", "Muted Olive": "Zaitun Redup", "Deep Green": "Hijau Gelap", "Muted Sage": "Sage Redup",
  "Fresh Green": "Hijau Segar", "Pale Pistachio": "Pistachio Muda", "Pale Aqua": "Aqua Muda", "Dusty Lilac": "Lilac Redup",
  "Soft Lilac": "Lilac Lembut", "Soft Pink": "Pink Lembut",
} as const;
export type ToneWord = keyof typeof TONES;
export const toneIn = (word: ToneWord): Bi => ({ ms: TONES[word], en: word });

const CARD: Record<string, ShadeCard> = {
  "LUMI LILAC": { tone: "#c0b8dc", word: "Soft Lilac" },
  "LUMI MIDNIGHT": { tone: "#2d374e", word: "Deep Navy" },
  "LUMI BLUSH": { tone: "#f0cfd3", word: "Blush Pink" },
  "LUMI MAHOGANY": { tone: "#a98896", word: "Dusty Mauve" },
  "LUMI AURORA": { tone: "#dad6e6", word: "Pale Lavender" },
  "LUMI LUXE": { tone: "#5a6b83", word: "Slate Blue" },
  "LUMI CELANDO": { tone: "#bcccc0", word: "Sage Mint" },
  "LUMI DUSTY OLIVE": { tone: "#b0ab9e", word: "Olive Grey" },
  "LUMI CHAMPAGNE SAND": { tone: "#b9bde0", word: "Soft Lavender" },
  "LUMI SKY": { tone: "#cddaeb", word: "Soft Sky" },
  "DARK BROWN": { tone: "#75462f", word: "Rich Chestnut" },
  "SOFT PINK": { tone: "#ebc0c1", word: "Petal Pink" },
  "ASH BLUE": { tone: "#3d90c8", word: "Bright Blue" },
  "MAROON": { tone: "#84313c", word: "Wine Red" },
  "EMERALD GREEN": { tone: "#277c7d", word: "Rich Teal" },
  "CHAMPAGNE": { tone: "#ede3d2", word: "Warm Ivory" },
  "LIME SOLERO": { tone: "#8eebe2", word: "Fresh Mint" },
  "DARK PURPLE": { tone: "#6a4a67", word: "Deep Violet" },
  "MOCHA": { tone: "#c39c80", word: "Warm Tan" },
  "SILVER": { tone: "#d5e3f4", word: "Icy Blue" },
  "KHAKI": { tone: "#ebebe9", word: "Soft White" },
  "BLACK": { tone: "#212121", word: "True Ebony" },
};

export const shadeCard = (shade: string): ShadeCard | null =>
  CARD[shade.trim().replace(/\s+/g, " ").toUpperCase()] ?? null;

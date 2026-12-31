/** v1.56.0 — a Malaysian delivery address, one part per line.
 *
 * The page and the Worker both use this file, so what the form accepts and
 * what the server accepts cannot drift. The order still stores ONE text (the
 * portal reads `address`), always in this shape:
 *
 *   08-01-02, Residensi Temenggong
 *   Persiaran Indahpura 6
 *   Bandar Indahpura            (only if given)
 *   81000 Kulai
 *   Johor
 *
 * Imports nothing: the Worker bundles it. */

import { sayIn, type Lang } from "./lang";

export interface AddressParts {
  unit: string; street: string; area: string; postcode: string; city: string; state: string;
  /** The customer said a postcode and state that look mismatched are right. */
  confirmed?: boolean;
}
export type AddressField = "unit" | "street" | "area" | "postcode" | "city" | "state";
export type AddressErrors = Partial<Record<AddressField, string>>;

export const EMPTY_ADDRESS: AddressParts = { unit: "", street: "", area: "", postcode: "", city: "", state: "" };

export const ADDRESS_MAX: Record<AddressField, number> = {
  unit: 100, street: 120, area: 100, postcode: 5, city: 60, state: 20,
};

/** Names as the portal's map knows them. */
export const STATES = [
  "Johor", "Kedah", "Kelantan", "Kuala Lumpur", "Labuan", "Melaka", "Negeri Sembilan", "Pahang",
  "Perak", "Perlis", "Pulau Pinang", "Putrajaya", "Sabah", "Sarawak", "Selangor", "Terengganu",
] as const;

/** Pos Malaysia's state blocks, the same table as the portal's lib/my-postcode.ts.
    A few towns near a border use the neighbour's postcode, so a mismatch is
    something to confirm, never a refusal. */
const RANGES: readonly [number, number, string][] = [
  [1000, 2999, "Perlis"], [5000, 9999, "Kedah"], [10000, 14999, "Pulau Pinang"],
  [15000, 18999, "Kelantan"], [20000, 24999, "Terengganu"], [25000, 28999, "Pahang"],
  [30000, 36999, "Perak"], [39000, 39999, "Pahang"], [40000, 48999, "Selangor"],
  [49000, 49999, "Pahang"], [50000, 60999, "Kuala Lumpur"], [62000, 62999, "Putrajaya"],
  [63000, 68999, "Selangor"], [69000, 69999, "Pahang"], [70000, 73999, "Negeri Sembilan"],
  [75000, 78999, "Melaka"], [79000, 86999, "Johor"], [87000, 87999, "Labuan"],
  [88000, 91999, "Sabah"], [93000, 98999, "Sarawak"],
];

export function stateOfPostcode(postcode: string): string | null {
  if (!/^\d{5}$/.test(postcode)) return null;
  const n = Number(postcode);
  return RANGES.find(([lo, hi]) => n >= lo && n <= hi)?.[2] ?? null;
}

/** One line of text: no line breaks, no doubled spaces, no comma left at an end. */
const tidy = (v: unknown): string =>
  (typeof v === "string" ? v : "").replace(/\s+/g, " ").replace(/^[\s,]+|[\s,]+$/g, "");

export function tidyAddress(v: unknown): AddressParts {
  const o = (typeof v === "object" && v !== null ? v : {}) as Record<string, unknown>;
  return {
    unit: tidy(o.unit), street: tidy(o.street), area: tidy(o.area),
    postcode: tidy(o.postcode), city: tidy(o.city), state: tidy(o.state),
    confirmed: o.confirmed === true,
  };
}

export const addressBlank = (v: AddressParts): boolean => {
  const p = tidyAddress(v);
  return !(p.unit || p.street || p.area || p.postcode || p.city || p.state);
};

/** The state this postcode normally belongs to, when it is not the one chosen. */
export function addressMismatch(p: AddressParts): string | null {
  const usual = stateOfPostcode(p.postcode.trim());
  return usual && p.state && usual !== p.state ? usual : null;
}

/** What is wrong, per field. Empty means the address can be delivered to. */
export function checkAddress(v: AddressParts, lang: Lang = "ms"): AddressErrors {
  const p = tidyAddress(v);
  const t = sayIn(lang);
  const e: AddressErrors = {};
  const letters = (s: string): number => (s.match(/\p{L}/gu) ?? []).length;
  if (!p.unit) e.unit = t("Isi nombor rumah, lot atau unit.", "Enter the house, lot or unit number.");
  if (letters(p.street) < 3) e.street = t("Isi nama jalan atau kampung.", "Enter the street or kampung name.");
  if (!/^\d{5}$/.test(p.postcode)) e.postcode = t("Isi poskod 5 digit.", "Enter the 5-digit postcode.");
  else if (!stateOfPostcode(p.postcode)) e.postcode = t("Ini bukan poskod Malaysia. Sila semak semula.", "This is not a Malaysian postcode. Please check it.");
  if (letters(p.city) < 2) e.city = t("Isi bandar atau pekan.", "Enter the city or town.");
  if (!(STATES as readonly string[]).includes(p.state)) e.state = t("Pilih negeri.", "Choose the state.");
  else if (!p.confirmed && !e.postcode && addressMismatch(p)) {
    e.state = t(`Poskod ${p.postcode} biasanya di ${addressMismatch(p)}. Semak kedua-duanya, atau tandakan kotak untuk sahkan.`,
      `Postcode ${p.postcode} is usually in ${addressMismatch(p)}. Check both, or tick the box to confirm.`);
  }
  for (const k of Object.keys(ADDRESS_MAX) as AddressField[]) {
    if (!e[k] && p[k].length > ADDRESS_MAX[k]) e[k] = t(`Maksimum ${ADDRESS_MAX[k]} aksara.`, `Please keep this under ${ADDRESS_MAX[k]} characters.`);
  }
  return e;
}

export function formatAddress(v: AddressParts): string {
  const p = tidyAddress(v);
  return [p.unit, p.street, p.area, `${p.postcode} ${p.city}`, p.state].filter(Boolean).join("\n");
}

/** A stored address back into its parts, or null when it was typed in the old
    single box. Never guessed: a wrong guess is a parcel at the wrong door. */
export function parseAddress(text: string | null | undefined): AddressParts | null {
  const lines = (text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length !== 4 && lines.length !== 5) return null;
  const state = lines[lines.length - 1]!;
  const town = /^(\d{5}) (.+)$/.exec(lines[lines.length - 2]!);
  if (!town) return null;
  const p: AddressParts = {
    unit: lines[0]!, street: lines[1]!, area: lines.length === 5 ? lines[2]! : "",
    postcode: town[1]!, city: town[2]!, state,
  };
  if (addressMismatch(p)) p.confirmed = true; // it was confirmed when it was saved
  return Object.keys(checkAddress(p)).length === 0 ? p : null;
}

/** Malaysian or foreign, a number we can call has at least nine digits. */
export const phoneLooksRight = (v: string): boolean => {
  const n = v.replace(/\D/g, "").length;
  return n >= 9 && n <= 15;
};

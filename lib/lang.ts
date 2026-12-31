/**
 * The shop's two languages (v1.66.0).
 *
 * The owner: "this website require Bahasa Malaysia as a main since it is a
 * hijab". So every page is written, built and first shown in Bahasa Malaysia,
 * and English is the choice of whoever presses EN.
 *
 * Both versions of a sentence sit side by side where it is used:
 *
 *     const { t } = useLang();
 *     t("Troli", "Cart")
 *
 * There are no translation files, so a sentence cannot be changed in one
 * language and forgotten in the other. Bahasa Malaysia comes first, always.
 *
 * The choice is a cookie, set only when someone picks English: the Worker reads
 * it too, so its messages and emails come in the same language as the page.
 */
export type Lang = "ms" | "en";
/** A label kept in a table rather than on a page. */
export interface Bi { ms: string; en: string }

export const LANG_COOKIE = "elfia_lang";

/** From a Cookie header or document.cookie. Anything but a clear "en" is ms. */
export const langOf = (cookies: string | null | undefined): Lang =>
  /(?:^|;\s*)elfia_lang=en(?:;|$)/.test(cookies ?? "") ? "en" : "ms";

export interface Say { (label: Bi): string; <M, E>(ms: M, en: E): M | E }

export const sayIn = (lang: Lang): Say =>
  (<M, E>(ms: M | Bi, en?: E) => en === undefined && typeof ms === "object" && ms !== null && "ms" in ms
    ? (ms as Bi)[lang] : lang === "en" ? en : ms) as Say;

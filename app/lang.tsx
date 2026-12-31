"use client";

/** v1.66.0 — the language on the page. See lib/lang.ts for the why. */
import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";

import { LANG_COOKIE, langOf, sayIn, type Lang, type Say } from "@/lib/lang";

const CHANGED = "elfia-lang";
const subscribe = (cb: () => void) => { window.addEventListener(CHANGED, cb); return () => window.removeEventListener(CHANGED, cb); };
const read = (): Lang => langOf(document.cookie);
/* The page is built in Bahasa Malaysia, so that is what the first paint is. */
const built = (): Lang => "ms";

export function setLang(lang: Lang): void {
  document.cookie = `${LANG_COOKIE}=${lang}; Path=/; SameSite=Lax; Max-Age=${lang === "en" ? 31536000 : 0}${location.protocol === "https:" ? "; Secure" : ""}`;
  window.dispatchEvent(new Event(CHANGED));
}

export function useLang(): { lang: Lang; t: Say } {
  const lang = useSyncExternalStore(subscribe, read, built);
  return useMemo(() => ({ lang, t: sayIn(lang) }), [lang]);
}

/** For pages rendered on the server, which cannot call a hook. */
export function T({ ms, en }: { ms: ReactNode; en: ReactNode }) {
  return <>{useLang().lang === "en" ? en : ms}</>;
}

/** BM | EN. `className` colours it for where it sits. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang } = useLang();
  /* A screen reader picks its voice from this. */
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return (
    <span role="group" aria-label="Bahasa / Language" className={`inline-flex items-center ${className}`}>
      {([["ms", "BM", "Bahasa Malaysia"], ["en", "EN", "English"]] as const).map(([k, short, name], i) => (
        <span key={k} className="inline-flex items-center">
          {i > 0 && <span aria-hidden className="opacity-50">|</span>}
          <button type="button" lang={k} aria-label={name} aria-pressed={lang === k} onClick={() => setLang(k)}
            className={`px-2 py-1 ${lang === k ? "font-bold underline underline-offset-4" : "opacity-75 hover:opacity-100"}`}>
            {short}
          </button>
        </span>
      ))}
    </span>
  );
}

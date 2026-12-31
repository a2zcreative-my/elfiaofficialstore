"use client";

/**
 * Track my order — /track (v0.9.0).
 *
 * The order page is reached by a private token link shown once at checkout,
 * which customers lose. This finds it again from the two things they always
 * remember: the order number on their receipt and the phone number they gave.
 *
 * The Worker does the matching and the rate limiting; this page deliberately
 * shows the SAME message whether the order number was wrong or the phone was,
 * so it can never be used to learn which order numbers exist.
 *
 * v1.4.0 — blush layout, same logic.
 *
 * v1.54.0 — the order number is optional. A phone number alone shows how the
 * orders are doing and nothing more: it is not a secret, and an order page
 * carries a home address and a Cancel button. Opening one still takes both.
 *
 * v1.60.1 — the owner: "this one need to minimalist it". One box and one
 * button, like the login page. The order number box opens from a link.
 *
 * v1.61.1 — the list of orders from this device is gone: it opened a home
 * address to whoever used the browser next.
 */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { btnClass, fmtRM, inputClass, labelClass, waLink, type StoreConfig } from "@/lib/config";
import type { Lang } from "@/lib/lang";

import { useLang } from "./../lang";
import { Skel, StatusPill } from "./../ui";

interface PhoneOrder { status: string; total_cents: number; month: string }

/** "December 2026" from "2026-12". */
const monthName = (m: string, lang: Lang): string =>
  new Date(`${m}-01T00:00:00Z`).toLocaleString(lang === "en" ? "en-MY" : "ms-MY", { timeZone: "UTC", month: "long", year: "numeric" });

export default function Track() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [form, setForm] = useState({ order_number: "", phone: "" });
  const [state, setState] = useState<"idle" | "searching">("idle");
  const [error, setError] = useState("");
  const [found, setFound] = useState<PhoneOrder[] | null>(null);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [withNumber, setWithNumber] = useState(false);
  /* v1.44.0 — skeleton until the first fetch lands. The only thing this page
     fetches decides whether "Still stuck?" offers WhatsApp or a plain
     sentence; until it answers, that line is a block rather than the wrong
     one of the two. */
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => {
    void fetch("/api/v1/store-config").then((r) => (r.ok ? r.json() : null))
      .then((j: StoreConfig | null) => setConfig(j)).catch(() => null)
      .finally(() => setConfigLoaded(true));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.phone.trim()) return;
    setState("searching"); setError(""); setFound(null);
    try {
      if (!form.order_number.trim()) {
        const r = await fetch("/api/v1/orders/by-phone", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: form.phone }),
        });
        const j = (await r.json()) as { orders?: PhoneOrder[]; error?: { message?: string } };
        if (!r.ok || !j.orders) setError(j.error?.message ?? t("Kami tidak dapat menyemak nombor itu. Sila cuba lagi.", "We could not check that number. Please try again."));
        else if (j.orders.length === 0) setError(t("Tiada pesanan dalam 90 hari lepas dengan nombor itu. Semak sama ada itu nombor yang anda guna semasa membuat pesanan.", "No orders from the last 90 days with that number. Check that it is the one you used at checkout."));
        else setFound(j.orders);
        setState("idle");
        return;
      }
      const r = await fetch("/api/v1/orders/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const j = (await r.json()) as { token?: string; error?: { message?: string } };
      if (r.ok && j.token) { router.push(`/order?t=${j.token}`); return; }
      setError(j.error?.message ?? t("Kami tidak jumpa pesanan itu.", "We could not find that order."));
    } catch {
      setError(t("Masalah rangkaian. Sila cuba lagi.", "Network problem — please try again."));
    }
    setState("idle");
  };

  const digits = config?.whatsapp_digits ?? "";
  const showWa = Boolean(digits) && digits !== "60000000000" && digits.replace(/\D/g, "").length >= 9;

  return (
    <main className="px-5 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-sm">
        <h1 className="text-center text-3xl font-bold text-elfia-ink">{t("Jejak pesanan saya", "Track my order")}</h1>
        <p className="mt-2 text-center text-sm text-elfia-body">
          {t("Isi nombor telefon yang anda guna semasa membuat pesanan.", "Enter the phone number you used at checkout.")}
        </p>

        <form onSubmit={submit} className="mt-8 space-y-4">
          <label className="block">
            <span className={labelClass}>{t("Nombor telefon / WhatsApp", "Phone / WhatsApp number")}</span>
            <input className={inputClass} value={form.phone} placeholder="012 345 6789"
              maxLength={40} required inputMode="tel" autoComplete="tel"
              onChange={(e) => { setFound(null); setForm((f) => ({ ...f, phone: e.target.value })); }} />
          </label>
          {withNumber ? (
            <label className="block">
              <span className={labelClass}>{t("Nombor pesanan", "Order number")}</span>
              <input className={`${inputClass} font-mono tracking-wide uppercase`} value={form.order_number}
                placeholder="ELF-200826-6" maxLength={40} autoFocus autoComplete="off"
                onChange={(e) => setForm((f) => ({ ...f, order_number: e.target.value }))} />
            </label>
          ) : (
            <button type="button" onClick={() => setWithNumber(true)}
              className="py-1 text-left text-sm font-semibold text-elfia-deep underline underline-offset-4">
              {t("Bayar, ubah atau batal dengan nombor pesanan anda", "Pay, change or cancel with your order number")}
            </button>
          )}
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <button type="submit" className={`${btnClass} w-full`} disabled={state === "searching"}>
            {state === "searching" ? t("Mencari…", "Looking…") : t("Cari pesanan saya", "Find my order")}
          </button>
        </form>

        {found && (
          <section role="status" className="mt-8">
            <p className={labelClass}>{t("Pesanan dengan nombor telefon ini", "Orders with this phone number")}</p>
            <ul className="divide-y divide-elfia-line border-y border-elfia-line">
              {found.map((o, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    <span className="block font-semibold tabular-nums text-elfia-ink">{fmtRM(o.total_cents)}</span>
                    <span className="block text-xs text-elfia-muted">{monthName(o.month, lang)}</span>
                  </span>
                  <StatusPill status={o.status} />
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-elfia-muted">
              {t("Untuk melindungi alamat anda, nombor pesanan juga diperlukan untuk membuka pesanan.", "To protect your address, opening an order also needs its order number.")}
              {showWa && (
                <>
                  {" "}{t("Hilang nombor itu?", "Lost it?")}{" "}
                  <a className="font-semibold text-elfia-deep underline" rel="noopener noreferrer" target="_blank"
                    href={waLink(digits, t("Hai ELFIA! Nombor pesanan saya hilang. Boleh hantar kepada saya? Ini nombor yang saya guna untuk membuat pesanan.", "Hi ELFIA! I lost my order number. Can you send it to me? This is the number I ordered with."))}>
                    {t("Tanya kami di WhatsApp", "Ask us on WhatsApp")}
                  </a>
                  {" "}{t("daripada nombor telefon yang sama.", "from the same phone number.")}
                </>
              )}
            </p>
          </section>
        )}

        <div className="mt-8 border-t border-elfia-line pt-6 text-center text-xs text-elfia-muted">
          {!configLoaded ? <Skel className="mx-auto h-3 w-40" /> : (
            <p>
              {t("Perlukan bantuan?", "Need help?")}{" "}
              {showWa ? (
                <a className="font-semibold text-elfia-deep underline underline-offset-4" rel="noopener noreferrer" target="_blank"
                  href={waLink(digits, t("Hai ELFIA! Saya tidak jumpa pesanan saya — ", "Hi ELFIA! I cannot find my order — "))}>
                  {t("WhatsApp kami", "WhatsApp us")}
                </a>
              ) : (
                <>{t("Hantar mesej kepada kami dan kami akan carikan untuk anda.", "Message us and we will find it for you.")}</>
              )}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}

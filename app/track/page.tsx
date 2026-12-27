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
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { btnClass, fmtRM, fmtWhen, inputClass, labelClass, readRecent, waLink, type RecentOrder, type StoreConfig } from "@/lib/config";

import { Icon, Skel, StatusPill } from "./../ui";

interface PhoneOrder { status: string; total_cents: number; month: string }

/** "December 2026" from "2026-12". */
const monthName = (m: string): string =>
  new Date(`${m}-01T00:00:00Z`).toLocaleString("en-MY", { timeZone: "UTC", month: "long", year: "numeric" });

export default function Track() {
  const router = useRouter();
  const [form, setForm] = useState({ order_number: "", phone: "" });
  const [state, setState] = useState<"idle" | "searching">("idle");
  const [error, setError] = useState("");
  const [found, setFound] = useState<PhoneOrder[] | null>(null);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [recent, setRecent] = useState<RecentOrder[]>([]);
  /* v1.44.0 — skeleton until the first fetch lands. The only thing this page
     fetches decides whether "Still stuck?" offers WhatsApp or a plain
     sentence; until it answers, that line is a block rather than the wrong
     one of the two. */
  const [configLoaded, setConfigLoaded] = useState(false);

  useEffect(() => { setRecent(readRecent()); }, []);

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
        if (!r.ok || !j.orders) setError(j.error?.message ?? "We could not check that number. Please try again.");
        else if (j.orders.length === 0) setError("No orders from the last 90 days with that number. Check that it is the one you used at checkout.");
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
      setError(j.error?.message ?? "We could not find that order.");
    } catch {
      setError("Network problem — please try again.");
    }
    setState("idle");
  };

  const digits = config?.whatsapp_digits ?? "";
  const showWa = Boolean(digits) && digits !== "60000000000" && digits.replace(/\D/g, "").length >= 9;

  return (
    <main className="px-4 py-6 sm:px-6 sm:py-14">
      <div className="mx-auto w-full max-w-md">
        <div className="text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
            <Icon name="clock-history" size={22} />
          </span>
          <h1 className="mt-3 text-2xl font-bold text-elfia-ink sm:text-3xl">Track my order</h1>
          <p className="mx-auto mt-1.5 text-sm text-elfia-muted">
            Enter the phone number you used at checkout to see your order status.
          </p>
        </div>

        {/* Orders placed on THIS device — no sign-in, no lookup. The commonest
            case is a customer who simply refreshed and lost the tab. */}
        {recent.length > 0 && (
          <div className="mt-6 rounded-2xl border border-elfia-line bg-white p-5">
            <p className="text-sm font-semibold text-elfia-ink">Orders from this device</p>
            <div className="mt-2 space-y-1">
              {recent.map((o) => (
                <Link key={o.token} href={`/order?t=${o.token}`}
                  className="flex items-center justify-between rounded-xl px-2 py-2.5 text-sm hover:bg-elfia-cream">
                  <span className="font-semibold text-elfia-deep">{o.order_number}</span>
                  <span className="flex items-center gap-1.5 text-xs text-elfia-muted">
                    {fmtWhen(o.at)} <Icon name="chevron" size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={submit} className="mt-4 rounded-2xl border border-elfia-line bg-white p-5">
          <label className="block">
            <span className={labelClass}>Phone / WhatsApp number</span>
            <input className={inputClass} value={form.phone} placeholder="012 345 6789"
              maxLength={40} required autoFocus inputMode="tel" autoComplete="tel"
              onChange={(e) => { setFound(null); setForm((f) => ({ ...f, phone: e.target.value })); }} />
          </label>
          <label className="mt-4 block">
            <span className={labelClass}>Order number (optional)</span>
            <input className={`${inputClass} font-mono tracking-wide uppercase`} value={form.order_number}
              placeholder="ELF-200826-6" maxLength={40}
              onChange={(e) => setForm((f) => ({ ...f, order_number: e.target.value }))} />
            <span className="mt-1.5 block text-xs text-elfia-muted">Add it to open, pay for, change or cancel the order.</span>
          </label>
          <button type="submit" className={`${btnClass} mt-5 w-full`} disabled={state === "searching"}>
            {state === "searching" ? "Looking…" : "Find my order"}
          </button>
          {error && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p>}
        </form>

        {found && (
          <section role="status" className="mt-4 rounded-2xl border border-elfia-line bg-white p-5">
            <p className="text-sm font-semibold text-elfia-ink">Orders with this number</p>
            <ul className="mt-2 divide-y divide-elfia-line">
              {found.map((o, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>
                    <span className="block font-semibold tabular-nums text-elfia-ink">{fmtRM(o.total_cents)}</span>
                    <span className="block text-xs text-elfia-muted">{monthName(o.month)}</span>
                  </span>
                  <StatusPill status={o.status} />
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs leading-relaxed text-elfia-muted">
              To protect your address, opening an order also needs its order number.
              {showWa && (
                <>
                  {" "}Lost it?{" "}
                  <a className="font-semibold text-elfia-deep underline" rel="noopener noreferrer" target="_blank"
                    href={waLink(digits, "Hi ELFIA! I lost my order number. Can you send it to me? This is the number I ordered with.")}>
                    Ask us on WhatsApp
                  </a>
                  {" "}from the same phone number.
                </>
              )}
            </p>
          </section>
        )}

        {!configLoaded && <Skel className="mx-auto mt-5 h-3 w-64 max-w-full" />}
        {configLoaded && <p className="mt-5 text-center text-xs text-elfia-muted">
          Still stuck?{" "}
          {showWa ? (
            <a className="font-semibold text-elfia-deep underline" rel="noopener noreferrer" target="_blank"
              href={waLink(digits, "Hi ELFIA! I cannot find my order — ")}>
              WhatsApp us
            </a>
          ) : (
            <>Message us and we will find it for you.</>
          )}{" "}
          or <Link href="/shop" className="underline hover:text-elfia-deep">keep shopping</Link>.
        </p>}
        <p className="mt-2 text-center text-xs text-elfia-muted">
          Ordering often?{" "}
          <Link href="/account" className="underline hover:text-elfia-deep">Create an account</Link>{" "}
          and every order stays in one place.
        </p>
      </div>
    </main>
  );
}

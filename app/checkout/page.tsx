"use client";

/** Checkout — collects delivery details, sends product IDs + quantities
    ONLY. The Worker prices everything, reserves stock and mints the order;
    on success the cart clears and the customer lands on their order page.

    v1.0.0 — the CEO watched someone refresh mid-checkout and lose the lot.
    Now every keystroke is kept on the device (never sent anywhere until they
    press the button), a signed-in customer's saved details fill it in, and
    the finished order is remembered locally so it can be reopened from
    /track without hunting for the link.

    v1.4.0 — blush layout, a two-step indicator, and the order summary in
    view while the form is filled, so nobody presses Place order without
    seeing what they are about to owe. */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import Link from "next/link";

import {
  btnClass, clearDraft, fmtRM, inputClass, labelClass, readCart, readDraft, rememberOrder,
  splitName, writeCart, writeDraft, type Account, type CartLine, type Product, type StoreConfig,
} from "@/lib/config";

import { Icon, Photo, Skel } from "./../ui";
import { AddressFields, focusFirstError } from "./../address-fields";
import { EMPTY_ADDRESS, addressBlank, checkAddress, formatAddress, parseAddress, phoneLooksRight, type AddressErrors, type AddressParts } from "@/lib/address";

export default function Checkout() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", phone: "", email: "", notes: "", website: "" });
  /* v1.56.0 — one checked field per line of the address. `oldText` is one from
     the old single box, shown for the customer to copy from. */
  const [parts, setParts] = useState<AddressParts>(EMPTY_ADDRESS);
  const [oldText, setOldText] = useState("");
  const [addrErrors, setAddrErrors] = useState<AddressErrors>({});
  const [phoneError, setPhoneError] = useState("");
  /* v1.3.0 — PDPA marketing consent. Default OFF, never pre-ticked, not kept
     in the draft: consent is a decision made on this order, not a leftover. */
  const [marketing, setMarketing] = useState(false);
  const [state, setState] = useState<"idle" | "sending">("idle");
  const [error, setError] = useState("");
  const [openOrders, setOpenOrders] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [me, setMe] = useState<Account | null>(null);

  /* The summary. Prices come from the server here too — this panel must never
     disagree with what the Worker charges. */
  const [lines, setLines] = useState<CartLine[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  /* v1.44.0 — skeleton until the first fetch lands. `priced` flips when the
     products answer (so the summary never shows RM 0.00 for a full cart);
     `meChecked` flips when /auth/me answers, so "Ordering as a guest" is
     never said to someone who is about to turn out to be signed in. */
  const [priced, setPriced] = useState(false);
  const [meChecked, setMeChecked] = useState(false);

  useEffect(() => {
    const cart = readCart();
    if (cart.length === 0) { setEmpty(true); return; }
    setLines(cart);
    void fetch("/api/v1/products").then((r) => r.json())
      .then((j: { products: Product[] }) => setProducts(j.products)).catch(() => null)
      .finally(() => setPriced(true));
    void fetch("/api/v1/store-config").then((r) => r.json())
      .then((j: StoreConfig) => setConfig(j)).catch(() => null);

    // Whatever they had typed before the refresh.
    const { address: typed, parts: draftParts, ...draft } = readDraft();
    if (Object.keys(draft).length) setForm((f) => ({ ...f, ...draft }));
    if (draftParts) setParts({ ...EMPTY_ADDRESS, ...draftParts });
    else if (typed) setOldText(typed);
    // …and, if they are signed in, their saved details fill any gaps.
    void fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { customer: Account } | null) => {
        if (!j?.customer) return;
        setMe(j.customer);
        setForm((f) => ({
          ...f,
          name: f.name || j.customer.name,
          phone: f.phone || (j.customer.phone ?? ""),
          email: f.email || j.customer.email,
        }));
        const saved = parseAddress(j.customer.address);
        if (saved) setParts((p) => (addressBlank(p) ? saved : p));
        else if (j.customer.address) setOldText((t) => t || j.customer.address!);
      })
      .catch(() => null)
      .finally(() => setMeChecked(true));
  }, []);

  const rows = lines
    .map((l) => ({ line: l, product: products.find((p) => p.id === l.id) }))
    .filter((r): r is { line: CartLine; product: Product } => Boolean(r.product));
  const subtotal = rows.reduce((n, r) => n + r.product.price_cents * r.line.qty, 0);
  const shipping = config ? (subtotal >= config.free_above_cents ? 0 : config.shipping_cents) : null;

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => {
      const next = { ...f, [k]: e.target.value };
      // Kept on this device only. The honeypot is never saved.
      const { website: _drop, ...keep } = next;
      writeDraft({ ...keep, parts });
      return next;
    });
  const changeAddress = (next: AddressParts): void => {
    setParts(next);
    /* An error goes away as it is fixed; a new one waits for the button. */
    if (Object.keys(addrErrors).length) setAddrErrors(checkAddress(next));
    const { website: _drop, ...keep } = form;
    writeDraft({ ...keep, parts: next });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    const bad = checkAddress(parts);
    const badPhone = phoneLooksRight(form.phone) ? "" : "Please check this number. It looks too short or too long.";
    setAddrErrors(bad); setPhoneError(badPhone);
    if (badPhone || Object.keys(bad).length) { focusFirstError(e.currentTarget as HTMLElement); return; }
    setState("sending"); setError(""); setOpenOrders(false);
    try {
      const r = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customer: { ...form, address: formatAddress(parts), address_parts: parts, marketing }, items: readCart() }),
      });
      const j = (await r.json()) as { token?: string; order_number?: string; error?: { code?: string; message?: string } };
      if (!r.ok || !j.token) {
        setOpenOrders(j.error?.code === "open_orders");
        setError(j.error?.message ?? "Could not place the order — please try again.");
        setState("idle");
        return;
      }
      writeCart([]);   // the order now owns these items
      clearDraft();    // and the draft has served its purpose
      if (j.order_number) rememberOrder(j.order_number, j.token);
      router.push(`/order?t=${j.token}`);
    } catch {
      setError("Network problem — please try again.");
      setState("idle");
    }
  };

  if (empty) {
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-sm text-elfia-muted">Your cart is empty.</p>
        <Link href="/shop" className={`${btnClass} mt-4`}>Browse the shop</Link>
      </main>
    );
  }

  return (
    <main className="px-4 py-5 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-4xl">
        {/* step indicator */}
        <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide uppercase">
          <span className="flex items-center gap-1.5 text-elfia-deep">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-elfia-deep text-[10px] text-white">1</span>
            Details
          </span>
          <span className="h-px w-6 bg-elfia-line" />
          <span className="flex items-center gap-1.5 text-elfia-muted">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-elfia-blush text-[10px] text-elfia-muted">2</span>
            Payment
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold text-elfia-ink">Delivery details</h1>
        <p className="mt-1 text-sm text-elfia-muted">
          Place the order first — you pay on the next page.
        </p>
        {!meChecked ? (
          <Skel className="mt-2.5 h-3 w-64 max-w-full" />
        ) : me ? (
          <p className="mt-2 text-xs text-elfia-muted">
            Ordering as <span className="font-semibold text-elfia-body">{me.email}</span> — it will appear in your account.
          </p>
        ) : (
          <p className="mt-2 text-xs text-elfia-muted">
            Ordering as a guest, which is fine.{" "}
            <Link href="/account" className="underline hover:text-elfia-deep">Sign in</Link> if you would rather keep it in an account.
          </p>
        )}

        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_20rem] sm:items-start">
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-elfia-line bg-white p-5">
            <input type="text" value={form.website} onChange={set("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <label className="block">
              <span className={labelClass}>Full name *</span>
              <input className={inputClass} value={form.name} onChange={set("name")} required maxLength={120} autoComplete="name" />
            </label>
            <label className="block">
              <span className={labelClass}>Phone / WhatsApp * (we confirm your order here)</span>
              <input className={`${inputClass} ${phoneError ? "border-red-700" : ""}`} value={form.phone} aria-invalid={Boolean(phoneError)}
                onChange={(e) => { setPhoneError(""); set("phone")(e); }} required maxLength={40} inputMode="tel" autoComplete="tel" />
              {phoneError && <span className="mt-1 block text-xs font-medium text-red-700">{phoneError}</span>}
            </label>
            <AddressFields value={parts} onChange={changeAddress} errors={addrErrors} oldText={addressBlank(parts) ? oldText : null} />
            <label className="block">
              <span className={labelClass}>Email (optional, for order updates and your order link)</span>
              <input className={inputClass} value={form.email} onChange={set("email")} type="email" maxLength={200} autoComplete="email" />
            </label>
            <label className="block">
              <span className={labelClass}>Order notes (optional)</span>
              <input className={inputClass} value={form.notes} onChange={set("notes")} maxLength={300} />
            </label>
            <label className="flex items-start gap-2.5 rounded-xl bg-elfia-cream px-3 py-2.5">
              <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-elfia-line accent-elfia-deep" />
              <span className="text-xs leading-relaxed text-elfia-body">
                I agree to receive news and promotions from ELFIA by WhatsApp or email.
                Optional — you can withdraw anytime. <span className="text-elfia-muted">/ Saya bersetuju menerima berita dan promosi daripada ELFIA. Pilihan — boleh ditarik balik bila-bila masa.</span>
              </span>
            </label>
            <button type="submit" className={`${btnClass} w-full`} disabled={state === "sending"}>
              {state === "sending" ? "Placing order…" : "Place order"}
            </button>
            {error && (
              <p className="text-sm font-medium text-red-700">
                {error}{" "}
                {openOrders && <Link href="/track" className="underline underline-offset-2">Track order</Link>}
              </p>
            )}
            <p className="text-center text-[11px] text-elfia-muted">
              Your details are used to deliver this order — see our{" "}
              <Link href="/privacy" className="underline hover:text-elfia-deep">privacy policy</Link>{" "}
              and <Link href="/terms" className="underline hover:text-elfia-deep">terms</Link>.
            </p>
          </form>

          {/* order summary */}
          <aside className="rounded-2xl border border-elfia-line bg-white p-5 sm:sticky sm:top-24">
            <p className="text-sm font-semibold text-elfia-ink">Order summary</p>
            <div className="mt-3 space-y-2.5">
              {/* v1.44.0 — one skeleton line per cart line until priced, in
                  the summary row's own shape (thumb, name, qty, price). */}
              {!priced && lines.map((l) => (
                <div key={l.id} className="flex items-center gap-2.5" aria-busy="true">
                  <Skel className="h-12 w-10 shrink-0 rounded-lg" />
                  <div className="min-w-0 flex-1">
                    <Skel className="h-3 w-2/3" />
                    <Skel className="mt-1.5 h-2.5 w-10" />
                  </div>
                  <Skel className="h-3 w-14 shrink-0" />
                </div>
              ))}
              {priced && rows.map(({ line, product }) => (
                <div key={line.id} className="flex items-center gap-2.5">
                  <span className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-elfia-veil">
                    {product.image_key && (
                      <Photo k={product.image_key} alt="" sizes="60px" className="h-full w-full object-cover object-top" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-elfia-ink">{splitName(product.name).shade}</span>
                    <span className="block text-[11px] text-elfia-muted">Qty {line.qty}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold tabular-nums">{fmtRM(product.price_cents * line.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 border-t border-elfia-line pt-3 text-sm">
              <div className="flex justify-between">
                <span className="text-elfia-body">Subtotal</span>
                {priced ? <span className="font-semibold tabular-nums">{fmtRM(subtotal)}</span> : <Skel className="h-3.5 w-16" />}
              </div>
              <div className="mt-1.5 flex justify-between">
                <span className="text-elfia-body">Delivery</span>
                {!priced || shipping === null ? <Skel className="h-3.5 w-12" />
                  : <span className="font-semibold tabular-nums">{shipping === 0 ? <span className="text-emerald-700">FREE</span> : fmtRM(shipping)}</span>}
              </div>
              <div className="mt-3 flex justify-between border-t border-elfia-line pt-3 text-base font-bold">
                <span>Total</span>
                {priced
                  ? <span className="tabular-nums text-elfia-deep">{fmtRM(subtotal + (shipping ?? 0))}</span>
                  : <Skel className="h-5 w-24" />}
              </div>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-elfia-muted">
              <Icon name="shield" size={14} className="mt-px shrink-0 text-elfia-rose" />
              Every price is confirmed by our server when the order is placed — this panel can never charge you something different.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}

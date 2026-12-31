"use client";

/** Checkout — collects delivery details, sends product IDs + quantities
    ONLY. The Worker prices everything, reserves stock and mints the order;
    on success the cart clears and the customer lands on their order page.

    v1.0.0 — the CEO watched someone refresh mid-checkout and lose the lot.
    Now every keystroke is kept on the device (never sent anywhere until they
    press the button), and a signed-in customer's saved details fill it in.

    v1.4.0 — blush layout, a two-step indicator, and the order summary in
    view while the form is filled, so nobody presses Place order without
    seeing what they are about to owe.

    v1.65.0 — the owner showed an ordering page and asked for the order to
    work like it, in ELFIA's own look, with add-ons. Checkout is now the order
    itself: the pieces folded in a pile, each in its own colour, and under it
    one paper receipt that holds the lines (still changeable), the add-ons,
    the total and the delivery details. What is sent, and what the Worker
    does with it, has not changed.

    v1.65.0, the same day — the owner drew the receipt as it should look: the
    free-delivery line across its top, each line of the order on one row,
    the add-ons as a row of small buttons, three plain rows of totals, and one
    button under them, "Continue to Payment". So the delivery details now
    open under the total when that button is first pressed, and the button
    moves to the foot of them. They are already open for anyone who has typed
    some of them before, or is signed in. */
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import Link from "next/link";

import {
  btnClass, clearDraft, inputClass, labelClass, readCart, readDraft,
  writeCart, writeDraft, type Account, type Product, type StoreConfig,
} from "@/lib/config";

import { AddOns, ArrowRight, FreeDelivery, OrderLines, OrderLinesSkeleton, Receipt, RemoveAll, Stack, Totals, orderOf, pieceWord, useCart } from "./../order-kit";
import { Icon, Skel } from "./../ui";
import { AddressFields, focusFirstError } from "./../address-fields";
import { useLang } from "./../lang";
import { EMPTY_ADDRESS, addressBlank, checkAddress, formatAddress, parseAddress, phoneLooksRight, type AddressErrors, type AddressParts } from "@/lib/address";

export default function Checkout() {
  const router = useRouter();
  const { lang, t } = useLang();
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
  const [me, setMe] = useState<Account | null>(null);
  /* Whether the delivery details are showing. They open on the first press of
     "Continue to Payment", which then puts the cursor in the first of them. */
  const [details, setDetails] = useState(false);
  const [toName, setToName] = useState(false);
  const nameBox = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    if (!toName) return;
    nameBox.current?.focus();
    setToName(false);
  }, [toName]);

  /* The summary. Prices come from the server here too — this panel must never
     disagree with what the Worker charges. */
  /* v1.65.0 — the lines are live: the receipt can change them. */
  const { lines, ready } = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  /* v1.44.0 — skeleton until the first fetch lands. `priced` flips when the
     products answer (so the summary never shows RM 0.00 for a full cart);
     `meChecked` flips when /auth/me answers, so "Ordering as a guest" is
     never said to someone who is about to turn out to be signed in. */
  const [priced, setPriced] = useState(false);
  const [meChecked, setMeChecked] = useState(false);

  useEffect(() => {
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
    /* Someone part-way through them comes back to them open. */
    if (typed || Object.values(draft).some((v) => typeof v === "string" && v.trim() !== "")
      || (draftParts && !addressBlank({ ...EMPTY_ADDRESS, ...draftParts }))) setDetails(true);
    // …and, if they are signed in, their saved details fill any gaps.
    void fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { customer: Account } | null) => {
        if (!j?.customer) return;
        setMe(j.customer);
        setDetails(true);   // her saved details are filled in: show them to be checked
        setForm((f) => ({
          ...f,
          name: f.name || j.customer.name,
          phone: f.phone || (j.customer.phone ?? ""),
          email: f.email || j.customer.email,
        }));
        const saved = parseAddress(j.customer.address);
        if (saved) setParts((p) => (addressBlank(p) ? saved : p));
        else if (j.customer.address) setOldText((old) => old || j.customer.address!);
      })
      .catch(() => null)
      .finally(() => setMeChecked(true));
  }, []);

  const order = orderOf(lines, products, config);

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
    if (Object.keys(addrErrors).length) setAddrErrors(checkAddress(next, lang));
    const { website: _drop, ...keep } = form;
    writeDraft({ ...keep, parts: next });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) return;
    const bad = checkAddress(parts, lang);
    const badPhone = phoneLooksRight(form.phone) ? ""
      : t("Sila semak nombor ini. Nampaknya terlalu pendek atau terlalu panjang.", "Please check this number. It looks too short or too long.");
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
        setError(j.error?.message ?? t("Pesanan tidak dapat dibuat. Sila cuba lagi.", "Could not place the order — please try again."));
        setState("idle");
        return;
      }
      writeCart([]);   // the order now owns these items
      clearDraft();    // and the draft has served its purpose
      router.push(`/order?t=${j.token}`);
    } catch {
      setError(t("Masalah rangkaian. Sila cuba lagi.", "Network problem — please try again."));
      setState("idle");
    }
  };

  /* Not while the order is being placed: the cart is emptied a moment before
     the order page opens, and that is not an empty cart. */
  if (ready && lines.length === 0 && state === "idle") {
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-sm text-elfia-muted">{t("Troli anda kosong.", "Your cart is empty.")}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <Link href="/quick" className={btnClass}>{t("Pesanan pantas", "Quick order")}</Link>
          <Link href="/shop" className="inline-flex h-12 items-center px-2 text-sm font-semibold text-elfia-deep underline underline-offset-4">{t("Lihat kedai", "Browse the shop")}</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="px-4 py-5 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-5xl lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:items-start lg:gap-12">
        <div className="lg:sticky lg:top-36">
          {/* step indicator */}
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide uppercase">
            <span className="flex items-center gap-1.5 text-elfia-deep">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-elfia-deep text-[10px] text-white">1</span>
              {t("Pesanan anda", "Your order")}
            </span>
            <span className="h-px w-6 bg-elfia-line" />
            <span className="flex items-center gap-1.5 text-elfia-muted">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-elfia-blush text-[10px] text-elfia-muted">2</span>
              {t("Pembayaran", "Payment")}
            </span>
          </div>

          <h1 className="mt-3 text-elfia-ink">{t("Pesanan anda", "Your order")}</h1>
          <p className="mt-1.5 max-w-sm text-[15px] text-elfia-body">
            {t("Semak dahulu, tambah apa yang anda suka, kemudian beritahu kami alamat penghantaran. Anda bayar di halaman seterusnya.",
              "Check it, add anything you like, then tell us where to send it. You pay on the next page.")}
          </p>

          {/* The order as it will be packed. Until the prices are in it is a
              block the size of the pile, so the receipt does not jump. */}
          {priced ? <Stack rows={order.rows} className="mt-6 lg:mt-10" /> : <Skel className="mx-auto mt-6 h-[19rem] w-full max-w-[22rem] lg:mt-10" />}
          {priced && order.pieces > 0 && (
            <p className="mt-3 text-center text-sm text-elfia-muted">{t(`${pieceWord(order.pieces, t)}, dilipat dalam satu bungkusan`, `${pieceWord(order.pieces, t)}, folded into one parcel`)}</p>
          )}
        </div>

        <Receipt className="mt-8 lg:mt-0">
          <FreeDelivery order={order} config={config} priced={priced} className="mt-5" />
          <div className="mt-4 border-t border-elfia-line">
            {priced ? <OrderLines rows={order.rows} /> : <OrderLinesSkeleton n={lines.length} />}
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-elfia-line pt-1">
            <Link href="/quick" className="inline-flex min-h-11 items-center text-sm font-semibold text-elfia-deep underline underline-offset-4">{t("Tambah lagi", "Add more")}</Link>
            <RemoveAll />
          </div>

          <AddOns products={products} lines={lines} toFree={order.toFree} suggest compact className="mt-1 border-t border-elfia-line pt-4" />

          <div className="mt-4 border-t border-elfia-line pt-4">
            <Totals order={order} config={config} priced={priced} />
          </div>

          <form onSubmit={submit}>
            <input type="text" value={form.website} onChange={set("website")} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {details && (
              <div className="animate-reveal mt-6 space-y-4 border-t border-elfia-line pt-6">
                <div>
                  <h2 className="text-elfia-ink">{t("Maklumat penghantaran", "Delivery details")}</h2>
                  <p className="mt-1 text-sm text-elfia-muted">
                    {t("Buat pesanan dahulu. Anda bayar di halaman seterusnya.", "Place the order first — you pay on the next page.")}
                  </p>
                  {!meChecked ? (
                    <Skel className="mt-2.5 h-3 w-64 max-w-full" />
                  ) : me ? (
                    <p className="mt-2 text-xs text-elfia-muted">
                      {t(<>Memesan sebagai <span className="font-semibold text-elfia-body">{me.email}</span>. Pesanan ini akan muncul dalam akaun anda.</>,
                        <>Ordering as <span className="font-semibold text-elfia-body">{me.email}</span> — it will appear in your account.</>)}
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-elfia-muted">
                      {t(<>Sudah ada akaun? <Link href="/account" className="underline hover:text-elfia-deep">Log masuk</Link> dan pesanan ini akan disimpan dalam akaun anda.</>,
                        <>Already have an account? <Link href="/account" className="underline hover:text-elfia-deep">Sign in</Link> and this order goes in it.</>)}
                    </p>
                  )}
                </div>
                <label className="block">
                  <span className={labelClass}>{t("Nama penuh *", "Full name *")}</span>
                  <input ref={nameBox} className={inputClass} value={form.name} onChange={set("name")} required maxLength={120} autoComplete="name" />
                </label>
                <label className="block">
                  <span className={labelClass}>{t("Telefon / WhatsApp * (kami sahkan pesanan anda di sini)", "Phone / WhatsApp * (we confirm your order here)")}</span>
                  <input className={`${inputClass} ${phoneError ? "border-red-700" : ""}`} value={form.phone} aria-invalid={Boolean(phoneError)}
                    onChange={(e) => { setPhoneError(""); set("phone")(e); }} required maxLength={40} inputMode="tel" autoComplete="tel" />
                  {phoneError && <span className="mt-1 block text-xs font-medium text-red-700">{phoneError}</span>}
                </label>
                <AddressFields value={parts} onChange={changeAddress} errors={addrErrors} oldText={addressBlank(parts) ? oldText : null} />
                <label className="block">
                  <span className={labelClass}>{t("Emel (pilihan, untuk makluman dan pautan pesanan anda)", "Email (optional, for order updates and your order link)")}</span>
                  <input className={inputClass} value={form.email} onChange={set("email")} type="email" maxLength={200} autoComplete="email" />
                  {/* v1.65.0 — said before it happens, not after. */}
                  {meChecked && !me && (
                    <span className="mt-1.5 block text-xs leading-relaxed text-elfia-muted">
                      {t("Baru dengan ELFIA? Kami buka akaun anda dengan emel ini dan hantar pautan untuk tetapkan kata laluan. Biarkan kosong untuk memesan tanpa akaun.",
                        "New to ELFIA? We make your account from this email and send you a link to set a password. Leave it empty to order without one.")}
                    </span>
                  )}
                </label>
                <label className="block">
                  <span className={labelClass}>{t("Nota pesanan (pilihan)", "Order notes (optional)")}</span>
                  <input className={inputClass} value={form.notes} onChange={set("notes")} maxLength={300} />
                </label>
                <label className="flex items-start gap-2.5 rounded-xl bg-elfia-cream px-3 py-2.5">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-elfia-line accent-elfia-deep" />
                  <span className="text-xs leading-relaxed text-elfia-body">
                    {t("Saya bersetuju menerima berita dan promosi daripada ELFIA melalui WhatsApp atau emel. Pilihan — boleh ditarik balik bila-bila masa.",
                      "I agree to receive news and promotions from ELFIA by WhatsApp or email. Optional — you can withdraw anytime.")}
                  </span>
                </label>
              </div>
            )}
            {/* One button, always the last thing on the receipt. With the
                details closed it opens them; with them open it places the
                order, and the next page is where the customer pays. */}
            <button type={details ? "submit" : "button"} disabled={state === "sending"}
              /* preventDefault: opening the details turns this same button into
                 the one that submits, before this very press has finished. */
              onClick={details ? undefined : (e) => { e.preventDefault(); setDetails(true); setToName(true); }}
              className={`${btnClass} mt-5 h-14 w-full gap-2.5 text-base`}>
              {state === "sending" ? t("Membuat pesanan…", "Placing order…") : <>{t("Teruskan ke pembayaran", "Continue to Payment")} <ArrowRight /></>}
            </button>
            {error && (
              <p className="mt-3 text-sm font-medium text-red-700">
                {error}{" "}
                {openOrders && <Link href="/track" className="underline underline-offset-2">{t("Jejak pesanan", "Track order")}</Link>}
              </p>
            )}
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-elfia-muted">
              <Icon name="shield" size={14} className="mt-px shrink-0 text-elfia-rose" />
              {t("Semua harga disahkan oleh sistem kami semasa pesanan dibuat. Anda tidak akan dicaj jumlah yang berbeza daripada resit ini.",
                "Every price is confirmed by our server when the order is placed — this receipt can never charge you something different.")}
            </p>
            {details && (
              <p className="mt-2 text-center text-[11px] text-elfia-muted">
                {t(<>Maklumat anda digunakan untuk menghantar pesanan ini. Lihat <Link href="/privacy" className="underline hover:text-elfia-deep">dasar privasi</Link> dan <Link href="/terms" className="underline hover:text-elfia-deep">terma</Link> kami.</>,
                  <>Your details are used to deliver this order — see our <Link href="/privacy" className="underline hover:text-elfia-deep">privacy policy</Link> and <Link href="/terms" className="underline hover:text-elfia-deep">terms</Link>.</>)}
              </p>
            )}
          </form>
        </Receipt>
      </div>
    </main>
  );
}

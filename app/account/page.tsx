"use client";

/**
 * Account / Dashboard — /account.
 *
 * v1.0.0 — signed out: sign in or create an account. Signed in: saved details
 * (which prefill checkout) and every order the account owns, on any device.
 * An account is never required to buy.
 *
 * v1.65.0 — an order placed with an email makes the account by itself, with no
 * password. The link in the order's email opens this page at #set=…, where one
 * is chosen; "Forgot it, or never set one?" sends a new link.
 *
 * v1.4.0 — this is now the app's Profile tab, in the shape the CEO showed:
 * a greeting card, the four order states as tappable tiles with live counts,
 * quick access, and the member benefits. The benefits listed are the ones the
 * shop ACTUALLY gives (the Worker's free-delivery threshold, the restock
 * waitlist, order history) — there is no points balance or wallet here,
 * because ELFIA does not keep either and a number that means nothing is worse
 * than no number.
 *
 * v1.66.2 — the owner, of this page on a computer: "seem not so minimalist and
 * too much space gap". From lg up it is two columns: orders under a line of
 * tabs, and the saved details beside them, closed until Edit. What the menu,
 * top bar and footer already say there (new collection, quick access, member
 * benefits) shows on a phone only, where the CEO's Profile tab is unchanged.
 *
 * The session lives in an HttpOnly cookie the Worker sets, so no token is
 * readable by scripts on this page — there is nothing here for an XSS to
 * steal.
 */
import Link from "next/link";
import { AddressFields, focusFirstError } from "./../address-fields";
import { EMPTY_ADDRESS, addressBlank, checkAddress, formatAddress, parseAddress, type AddressErrors, type AddressParts } from "@/lib/address";
import { useCallback, useEffect, useState } from "react";

import {
  btnClass, btnGhost, clearDraft, fmtRM, fmtWhen, inputClass, labelClass, waLink,
  type Account, type AccountOrder, type StoreConfig,
} from "@/lib/config";
import type { Bi } from "@/lib/lang";

import { useLang } from "./../lang";
import { Icon, IconTile, Skel, SkelRows, StatusPill, useWishlist, type IconName } from "./../ui";

/** The four states the CEO's layout puts on the dashboard, mapped onto the
    order statuses this shop really has. Everything else (cancelled) lives
    under All, never hidden. */
const BUCKETS: { key: string; label: Bi; icon: IconName; match: (s: string) => boolean }[] = [
  { key: "to_pay", label: { ms: "Untuk Dibayar", en: "To Pay" }, icon: "receipt", match: (s) => s === "pending_payment" || s === "payment_review" },
  { key: "to_ship", label: { ms: "Untuk Dihantar", en: "To Ship" }, icon: "box", match: (s) => s === "paid" },
  { key: "to_receive", label: { ms: "Untuk Diterima", en: "To Receive" }, icon: "truck", match: (s) => s === "shipped" },
  { key: "completed", label: { ms: "Selesai", en: "Completed" }, icon: "check", match: (s) => s === "completed" },
];

/* v1.66.2 — shared by the page and its skeleton, so one lands on the other.
   The last row takes the slack, so long details never push the orders apart. */
const COLUMNS = "mx-auto w-full max-w-3xl lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_22rem] lg:grid-rows-[auto_auto_1fr] lg:gap-x-16 lg:gap-y-6";
const GREETING = "flex items-center gap-3.5 rounded-3xl bg-elfia-blush p-4 ring-1 ring-elfia-line sm:p-5 lg:col-span-2 lg:items-end lg:border-b lg:border-elfia-line lg:bg-transparent lg:px-0 lg:pt-0 lg:pb-5 lg:ring-0";

/* The footer brings its own space above it. 360px is the header, that space and
   the footer, so on a tall screen the footer ends at the bottom, not short of it. */
const SCREEN = "lg:min-h-[calc(100dvh-360px)] lg:pb-0";

const OrdersSkeleton = () => (
  <>
    <SkelRows rows={3} className="mt-3 lg:hidden" />
    <div className="hidden lg:block" aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex h-[57px] items-center justify-between border-b border-elfia-line">
          <Skel className="h-4 w-48" />
          <Skel className="h-4 w-36" />
        </div>
      ))}
    </div>
  </>
);

export default function AccountPage() {
  const { lang, t } = useLang();
  const [me, setMe] = useState<Account | null | "loading">("loading");
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  /* v1.44.0 — "No orders yet" must never show while the orders are still on
     their way; the list draws skeleton rows until the first answer lands. */
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup" | "link">("signin");
  /* v1.65.0 — the token from a password link, while there is one to spend. */
  const [link, setLink] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const go = (next: typeof mode) => { setMode(next); setError(""); setLinkSent(false); setLink(""); };
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "", website: "" });
  /* v1.56.0 — the address line by line, for sign-up and for saved details. */
  const [parts, setParts] = useState<AddressParts>(EMPTY_ADDRESS);
  const [addrErrors, setAddrErrors] = useState<AddressErrors>({});
  const showAddress = (text: string | null) => { setParts(parseAddress(text) ?? EMPTY_ADDRESS); setAddrErrors({}); };
  const changeAddress = (next: AddressParts) => {
    setParts(next); setSaved("");
    if (Object.keys(addrErrors).length) setAddrErrors(addressBlank(next) ? {} : checkAddress(next, lang));
  };
  /* Blank is allowed here; half an address is not. */
  const addressBad = (form: HTMLElement): boolean => {
    const bad = addressBlank(parts) ? {} : checkAddress(parts, lang);
    setAddrErrors(bad);
    if (Object.keys(bad).length === 0) return false;
    focusFirstError(form);
    return true;
  };
  /* v1.3.0 — PDPA marketing consent at sign-up. Default OFF, never pre-ticked. */
  const [marketing, setMarketing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [addAddress, setAddAddress] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [claim, setClaim] = useState({ order_number: "", phone: "" });
  const [claimMsg, setClaimMsg] = useState("");
  const [bucket, setBucket] = useState<string | null>(null);
  /* v1.66.2 — on a computer only; a phone shows both forms as it always has.
     `editing` keeps the details as they were, for Cancel. */
  const [editing, setEditing] = useState<Account | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const wishes = useWishlist();

  const loadOrders = useCallback(async () => {
    const r = await fetch("/api/v1/auth/orders").catch(() => null);
    if (r?.ok) setOrders(((await r.json()) as { orders: AccountOrder[] }).orders);
    setOrdersLoaded(true);
  }, []);

  useEffect(() => {
    /* Taken out of the address bar at once: it opens the account, and an
       address bar gets screenshotted and shared. */
    const token = window.location.hash.match(/^#set=([a-f0-9]{64})$/)?.[1];
    if (token) { setLink(token); window.history.replaceState(null, "", window.location.pathname); }
    else if (window.location.hash === "#link") setMode("link");
    void fetch("/api/v1/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { customer: Account } | null) => {
        setMe(j?.customer ?? null);
        if (j?.customer) { showAddress(j.customer.address); void loadOrders(); }
      })
      .catch(() => setMe(null));
    void fetch("/api/v1/store-config").then((r) => (r.ok ? r.json() : null))
      .then((j: StoreConfig | null) => setConfig(j)).catch(() => null);
  }, [loadOrders]);

  const askForLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/v1/auth/password-link", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: form.email }),
      });
      if (r.ok) setLinkSent(true);
      else setError(((await r.json()) as { error?: { message?: string } }).error?.message ?? t("Ada masalah. Sila cuba lagi.", "Something went wrong."));
    } catch { setError(t("Masalah rangkaian. Sila cuba lagi.", "Network problem — please try again.")); }
    setBusy(false);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!link && mode === "signup" && addressBad(e.currentTarget as HTMLElement)) return;
    setBusy(true); setError("");
    try {
      const r = await fetch(`/api/v1/auth/${link ? "password" : mode === "signup" ? "signup" : "login"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(link ? { token: link, password: form.password } : mode === "signup" ? { ...form, ...(addressBlank(parts) ? {} : { address: formatAddress(parts), address_parts: parts }), marketing } : { email: form.email, password: form.password }),
      });
      const j = (await r.json()) as { customer?: Account; error?: { message?: string } };
      if (!r.ok || !j.customer) { setError(j.error?.message ?? t("Ada masalah. Sila cuba lagi.", "Something went wrong.")); setBusy(false); return; }
      setMe(j.customer); showAddress(j.customer.address);
      setForm({ name: "", email: "", password: "", phone: "", website: "" });
      go("signin"); setShowPassword(false); setAddAddress(false);
      void loadOrders();
    } catch { setError(t("Masalah rangkaian. Sila cuba lagi.", "Network problem — please try again.")); }
    setBusy(false);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (me === null || me === "loading") return;
    if (addressBad(e.currentTarget as HTMLElement)) return;
    /* Left blank under an address from the old single box, that one is kept. */
    const address = !addressBlank(parts) ? { address: formatAddress(parts), address_parts: parts }
      : me.address && !parseAddress(me.address) ? {} : { address: "" };
    setBusy(true); setSaved("");
    const r = await fetch("/api/v1/auth/me", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: me.name, phone: me.phone, ...address }),
    });
    if (r.ok) {
      const { customer } = (await r.json()) as { customer: Account };
      setMe(customer); showAddress(customer.address); setSaved(t("Disimpan.", "Saved.")); setEditing(null);
    }
    setBusy(false);
  };

  /* v1.3.0 — PDPA: consent is given and withdrawn in the same place, one
     tap, effective immediately. */
  const toggleMarketing = async (next: boolean) => {
    if (me === null || me === "loading") return;
    setMe({ ...me, marketing: next }); // optimistic — the toggle must feel instant
    const r = await fetch("/api/v1/auth/me", {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ marketing: next }),
    }).catch(() => null);
    if (!r?.ok) setMe((cur) => (cur && cur !== "loading" ? { ...cur, marketing: !next } : cur));
  };

  const claimOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimMsg("");
    const r = await fetch("/api/v1/auth/claim", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(claim),
    });
    const j = (await r.json()) as { ok?: boolean; order_number?: string; error?: { message?: string } };
    if (r.ok && j.ok) { setClaimMsg(t(`${j.order_number} ditambah ke akaun anda.`, `${j.order_number} added to your account.`)); setClaim({ order_number: "", phone: "" }); void loadOrders(); }
    else setClaimMsg(j.error?.message ?? t("Pesanan itu tidak dapat ditambah.", "Could not add that order."));
  };

  const signOut = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    clearDraft(); // a half-filled checkout holds their name and address
    setMe(null); showAddress(null); setOrders([]); setOrdersLoaded(false);
    setEditing(null); setClaiming(false); setSaved(""); setBucket(null);
  };

  const cancelEdit = () => {
    if (!editing || me === null || me === "loading") return;
    setMe({ ...me, name: editing.name, phone: editing.phone });
    showAddress(editing.address); setEditing(null);
  };

  /* v1.44.0 — skeleton until the first fetch lands. Drawn in the signed-in
     layout (greeting card, the four order tiles, order rows) on the same
     <main> and max-w-3xl column, so a returning customer's page lands on top
     of its own shape rather than replacing a sentence. */
  if (me === "loading") {
    return (
      <main className={`px-4 py-4 sm:px-6 sm:py-10 ${SCREEN}`} aria-busy="true">
        <div className={COLUMNS}>
          <div className={GREETING}>
            <Skel className="h-12 w-12 shrink-0 rounded-full bg-white/80 lg:hidden" />
            <div className="min-w-0 flex-1">
              <Skel className="h-4 w-40 bg-white/80 lg:h-10 lg:w-60" />
              <Skel className="mt-2 h-3 w-52 bg-white/80 lg:h-4" />
            </div>
            <Skel className="h-8 w-20 shrink-0 rounded-full bg-white/80" />
          </div>
          <section className="mt-5 lg:mt-0">
            <div className="mb-3 flex items-end justify-between lg:mb-1">
              <Skel className="h-4 w-24 lg:h-7 lg:w-40" />
            </div>
            <Skel className="hidden h-5 w-96 lg:my-3 lg:block" />
            <div className="grid grid-cols-4 gap-2 sm:gap-3 lg:hidden">
              {BUCKETS.map((b) => (
                <div key={b.key} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-1 py-3.5 ring-1 ring-elfia-line">
                  <Skel className="h-9 w-9 rounded-full" />
                  <Skel className="h-2.5 w-12" />
                </div>
              ))}
            </div>
            <OrdersSkeleton />
          </section>
          <div className="hidden lg:block">
            <Skel className="h-7 w-40" />
            <Skel className="mt-4 h-4 w-48" />
            <Skel className="mt-2 h-4 w-32" />
            <Skel className="mt-2 h-4 w-56" />
          </div>
          <Skel className="mt-5 h-28 rounded-3xl lg:hidden" />
          <section className="mt-6 lg:hidden">
            <Skel className="mb-3 h-4 w-28" />
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white px-2 py-3.5 ring-1 ring-elfia-line">
                  <Skel className="h-10 w-10 rounded-full" />
                  <Skel className="h-2.5 w-12" />
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  }

  const freeAbove = config && config.free_above_cents > 0 ? fmtRM(config.free_above_cents) : null;

  const passwordBox = (isNew: boolean) => (
    <div>
      <label htmlFor="password" className={labelClass}>{link ? t("Kata laluan baharu", "New password") : t("Kata laluan", "Password")}{isNew ? t(" (sekurang-kurangnya 8 aksara)", " (at least 8 characters)") : ""}</label>
      <div className="relative">
        <input id="password" type={showPassword ? "text" : "password"} className={`${inputClass} pr-16`} value={form.password}
          required minLength={isNew ? 8 : 1} maxLength={200} autoCapitalize="none" autoCorrect="off" spellCheck={false}
          autoComplete={isNew ? "new-password" : "current-password"}
          onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
        <button type="button" onClick={() => setShowPassword((v) => !v)} aria-pressed={showPassword} aria-label={t("Papar kata laluan", "Show password")}
          className="absolute inset-y-0 right-0 px-4 text-xs font-semibold text-elfia-deep">
          {showPassword ? t("Sorok", "Hide") : t("Papar", "Show")}
        </button>
      </div>
    </div>
  );
  const quiet = "py-1 font-semibold text-elfia-deep underline underline-offset-4";

  /* --------------------------------- choosing a password, or asking to (v1.65.0) */
  if (link || (me === null && mode === "link")) {
    return (
      <main className={`px-5 py-10 sm:px-6 sm:py-16 lg:pt-12 ${SCREEN}`}>
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-center text-3xl font-bold text-elfia-ink">
            {link ? t("Tetapkan kata laluan anda", "Set your password") : linkSent ? t("Semak emel anda", "Check your email") : t("Dapatkan pautan kata laluan", "Get a password link")}
          </h1>
          <p role={linkSent ? "status" : undefined} className="mt-2 text-center text-sm text-elfia-body">
            {link ? t("Selepas itu, pesanan dan alamat anda ada di sini setiap kali anda log masuk.", "Then your orders and address are here whenever you sign in.")
              : linkSent ? t(<>Jika <span className="font-semibold break-words text-elfia-ink">{form.email}</span> mempunyai akaun ELFIA, pautan untuk menetapkan kata laluan sedang dihantar. Semak folder spam juga.</>,
                <>If <span className="font-semibold break-words text-elfia-ink">{form.email}</span> has an ELFIA account, a link to set the password is on its way. Look in spam too.</>)
              : t("Lupa kata laluan, atau pernah buat pesanan dengan emel anda tetapi belum menetapkannya? Kami akan emelkan pautan kepada anda.", "Forgot it, or ordered with your email and never set one? We will email you a link.")}
          </p>
          {!linkSent && (
            <form onSubmit={link ? submit : askForLink} className="mt-8 space-y-4 lg:mt-6">
              {link ? passwordBox(true) : (
                <label className="block">
                  <span className={labelClass}>{t("Emel", "Email")}</span>
                  <input type="email" className={inputClass} value={form.email} required maxLength={200} autoComplete="email"
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
                </label>
              )}
              {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
              <button type="submit" className={`${btnClass} w-full`} disabled={busy}>
                {busy ? t("Sila tunggu…", "Please wait…") : link ? t("Simpan dan log masuk", "Save and sign in") : t("Emelkan pautan", "Email me a link")}
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-elfia-body">
            {link && error
              ? <button type="button" onClick={() => { setMe(null); go("link"); }} className={quiet}>{t("Dapatkan pautan baharu", "Get a new link")}</button>
              : <button type="button" onClick={() => go("signin")} className={quiet}>{link && me ? t("Kekalkan kata laluan sekarang", "Keep my current password") : t("Kembali ke log masuk", "Back to sign in")}</button>}
          </p>
        </div>
      </main>
    );
  }

  /* ---------------------------------------------------------- signed out */
  if (me === null) {
    return (
      <main className={`px-5 py-10 sm:px-6 sm:py-16 lg:pt-12 ${SCREEN}`}>
        {/* v1.60.0 — the owner: "make it minimalist and nice for them to login".
            One heading, the boxes, one button. Wishlist, tracking and the shop
            are already in the menu. */}
        <div className="mx-auto w-full max-w-sm">
          <h1 className="text-center text-3xl font-bold text-elfia-ink">
            {mode === "signin" ? t("Selamat kembali", "Welcome back") : t("Daftar akaun", "Create an account")}
          </h1>
          <p className="mt-2 text-center text-sm text-elfia-body">
            {mode === "signin" ? t("Log masuk untuk lihat pesanan anda dan buat pesanan dengan lebih cepat.", "Sign in to see your orders and check out faster.") : t("Simpan pesanan dan alamat anda di satu tempat.", "Keep your orders and address in one place.")}
          </p>

          <form onSubmit={submit} className="mt-8 space-y-4 lg:mt-6">
            <input type="text" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            {mode === "signup" && (
              <label className="block">
                <span className={labelClass}>{t("Nama anda", "Your name")}</span>
                <input className={inputClass} value={form.name} required maxLength={120} autoComplete="name"
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </label>
            )}
            <label className="block">
              <span className={labelClass}>{t("Emel", "Email")}</span>
              <input type="email" className={inputClass} value={form.email} required maxLength={200} autoComplete="email"
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </label>
            {passwordBox(mode === "signup")}
            {mode === "signup" && (
              <>
                <label className="block">
                  <span className={labelClass}>{t("Telefon / WhatsApp (pilihan)", "Phone / WhatsApp (optional)")}</span>
                  <input className={inputClass} value={form.phone} maxLength={40} inputMode="tel" autoComplete="tel"
                    onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                </label>
                {/* Opens and stays open, so an address mistake is never hidden. */}
                {addAddress
                  ? <AddressFields value={parts} onChange={changeAddress} errors={addrErrors} optional />
                  : (
                    <button type="button" onClick={() => setAddAddress(true)} className="py-1 text-sm font-semibold text-elfia-deep underline underline-offset-4">
                      {t("Tambah alamat penghantaran (pilihan)", "Add delivery address (optional)")}
                    </button>
                  )}
                <label className="flex items-start gap-2.5">
                  <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-elfia-line accent-elfia-deep" />
                  <span className="text-xs leading-relaxed text-elfia-body">
                    {t("Saya bersetuju menerima berita dan promosi daripada ELFIA melalui WhatsApp atau emel. Pilihan — boleh ditarik balik bila-bila masa dalam akaun anda.",
                      "I agree to receive news and promotions from ELFIA by WhatsApp or email. Optional — withdraw anytime in your account.")}
                  </span>
                </label>
              </>
            )}
            {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
            <button type="submit" className={`${btnClass} w-full`} disabled={busy}>
              {busy ? t("Sila tunggu…", "Please wait…") : mode === "signin" ? t("Log masuk", "Sign in") : t("Daftar akaun", "Create account")}
            </button>
          </form>

          <p className="mt-5 text-center text-sm">
            <button type="button" onClick={() => go("link")} className={quiet}>{t("Lupa kata laluan, atau belum pernah menetapkannya?", "Forgot your password, or never set one?")}</button>
          </p>
          <p className="mt-3 text-center text-sm text-elfia-body">
            {mode === "signin" ? t("Baru di ELFIA?", "New to ELFIA?") : t("Sudah ada akaun?", "Already have an account?")}{" "}
            <button type="button" onClick={() => go(mode === "signin" ? "signup" : "signin")}
              className={quiet}>
              {mode === "signin" ? t("Daftar akaun", "Create an account") : t("Log masuk", "Sign in")}
            </button>
          </p>
          <p className="mt-6 border-t border-elfia-line pt-6 text-center text-xs text-elfia-muted lg:mt-3 lg:border-0 lg:pt-0">
            {t("Tidak perlu daftar dahulu. Buat pesanan dengan emel anda dan kami daftarkan akaun untuk anda.", "No need to sign up first. Order with your email and we make your account.")}{" "}
            <Link href="/track" className="font-semibold text-elfia-deep underline underline-offset-4">{t("Jejak pesanan", "Track an order")}</Link>
          </p>
        </div>
      </main>
    );
  }

  /* ----------------------------------------------------------- signed in */
  const countOf = (key: string) => orders.filter((o) => BUCKETS.find((b) => b.key === key)?.match(o.status)).length;
  const shownOrders = bucket ? orders.filter((o) => BUCKETS.find((b) => b.key === bucket)?.match(o.status)) : orders;
  const bucketLabel = BUCKETS.find((b) => b.key === bucket)?.label;
  const initial = (me.name.trim()[0] ?? "E").toUpperCase();
  const digits = config?.whatsapp_digits ?? "";
  const showWa = Boolean(digits) && digits !== "60000000000" && digits.replace(/\D/g, "").length >= 9;

  return (
    <main className={`px-4 py-4 sm:px-6 sm:py-10 ${SCREEN}`}>
      <div className={COLUMNS}>
        {/* greeting */}
        <div className={GREETING}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-lg font-bold text-elfia-deep lg:hidden">
            {initial}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-base font-bold text-elfia-ink lg:hidden">Salam, {me.name.split(" ")[0]}</p>
            <h1 className="hidden truncate text-3xl font-bold text-elfia-ink lg:block">Salam, {(editing ?? me).name.split(" ")[0]}</h1>
            <p className="truncate text-xs text-elfia-body lg:mt-1 lg:text-sm">{me.email}</p>
          </div>
          <button type="button" onClick={() => void signOut()}
            className="shrink-0 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-elfia-deep ring-1 ring-elfia-line lg:bg-transparent lg:px-0 lg:text-sm lg:underline lg:underline-offset-4 lg:ring-0">
            {t("Log keluar", "Sign out")}
          </button>
        </div>

        {/* my orders */}
        <section className="mt-5 min-w-0 lg:mt-0">
          <div className="mb-3 flex items-end justify-between lg:mb-1">
            <h2 className="text-[15px] font-bold text-elfia-ink">{t("Pesanan saya", "My orders")}</h2>
            {bucket && (
              <button type="button" onClick={() => setBucket(null)} className="text-xs font-semibold text-elfia-deep lg:hidden">
                {t("Lihat semua", "Show all")} ({orders.length})
              </button>
            )}
          </div>
          <div className={`grid grid-cols-4 gap-2 sm:gap-3 lg:gap-6 lg:border-b lg:border-elfia-line ${ordersLoaded && orders.length === 0 ? "lg:hidden" : "lg:flex"}`}>
            <button type="button" onClick={() => setBucket(null)} aria-pressed={bucket === null}
              className={`hidden border-b-2 py-2.5 text-sm font-medium lg:-mb-px lg:flex lg:items-center ${bucket === null ? "border-elfia-deep text-elfia-ink" : "border-transparent text-elfia-muted hover:text-elfia-deep"}`}>
              {t("Semua", "All")}
            </button>
            {BUCKETS.map((b) => {
              const n = countOf(b.key);
              const on = bucket === b.key;
              return (
                <button key={b.key} type="button" onClick={() => setBucket(on ? null : b.key)} aria-pressed={on}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-3.5 ring-1 transition-colors lg:-mb-px lg:flex-row lg:border-b-2 lg:bg-transparent lg:px-0 lg:py-2.5 lg:ring-0 ${
                    on ? "bg-elfia-veil ring-elfia-rose lg:border-elfia-deep" : "bg-white ring-elfia-line hover:ring-elfia-rose lg:border-transparent"}`}>
                  <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep lg:hidden">
                    <Icon name={b.icon} size={18} />
                    {n > 0 && (
                      <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-elfia-deep px-1 text-[10px] font-bold text-white">
                        {n > 9 ? "9+" : n}
                      </span>
                    )}
                  </span>
                  <span className={`text-center text-[10.5px] leading-tight font-medium text-elfia-ink lg:text-sm lg:leading-normal ${on ? "" : "lg:text-elfia-muted"}`}>
                    {t(b.label)}{n > 0 && <span className="hidden tabular-nums lg:inline"> ({n})</span>}
                  </span>
                </button>
              );
            })}
          </div>

          {/* v1.44.0 — skeleton until the first fetch lands; the empty state
              waits for the answer instead of standing in for it. */}
          {!ordersLoaded ? (
            <OrdersSkeleton />
          ) : orders.length === 0 ? (
            <div className="mt-3 rounded-2xl border border-elfia-line bg-white px-5 py-8 text-center lg:flex lg:items-center lg:justify-between lg:py-5">
              <p className="text-sm text-elfia-muted">{t("Belum ada pesanan dalam akaun ini.", "No orders on this account yet.")}</p>
              <Link href="/shop" className={`${btnClass} mt-4 lg:mt-0`}>{t("Lihat kedai", "Browse the shop")}</Link>
            </div>
          ) : shownOrders.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-elfia-line bg-white px-5 py-6 text-center text-sm text-elfia-muted lg:mt-0 lg:border-0 lg:bg-transparent lg:px-0 lg:text-left">
              {bucketLabel && t(`Tiada pesanan dalam ${bucketLabel.ms}.`, `Nothing in ${bucketLabel.en}.`)}
            </p>
          ) : (
            <div className="mt-3 space-y-2 lg:mt-0 lg:space-y-0">
              {shownOrders.map((o) => (
                <Link key={o.token} href={`/order?t=${o.token}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-elfia-line bg-white p-4 transition-colors hover:border-elfia-rose lg:flex-nowrap lg:gap-x-6 lg:border-0 lg:border-b lg:bg-transparent lg:px-0">
                  <span className="font-semibold text-elfia-deep lg:shrink-0">{o.order_number}</span>
                  <span className="text-sm font-bold tabular-nums lg:order-1 lg:shrink-0">{fmtRM(o.total_cents)}</span>
                  <span className="ml-auto lg:order-2 lg:ml-0 lg:w-36 lg:shrink-0 lg:text-right"><StatusPill status={o.status} /></span>
                  <span className="w-full text-xs text-elfia-muted lg:w-auto lg:min-w-0 lg:flex-1">
                    {fmtWhen(o.created_at, lang)}
                    {o.tracking_no && <> · {t("penjejakan", "tracking")} <span className="font-mono">{o.tracking_no}</span></>}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* promo — links to what the studio actually featured */}
        <Link href="/shop?c=featured"
          className="mt-5 flex items-center gap-4 overflow-hidden rounded-3xl bg-elfia-veil ring-1 ring-elfia-line lg:hidden">
          <span className="min-w-0 flex-1 p-5">
            <span className="block text-[11px] font-semibold tracking-[0.2em] text-elfia-deep/70 uppercase">{t("Koleksi baharu", "New collection")}</span>
            <span className="mt-1 block text-lg font-bold text-elfia-ink">ELFIA Exclusive</span>
            <span className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-elfia-deep">
              {t("Beli sekarang", "Shop now")} <Icon name="chevron" size={13} strokeWidth={2.2} />
            </span>
          </span>
          <span className="h-28 w-24 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/collection/campaign-salon.jpg" alt="" className="h-full w-full object-cover" style={{ objectPosition: "50% 25%" }} />
          </span>
        </Link>

        {/* quick access */}
        <section className="mt-6 lg:hidden">
          <h2 className="mb-3 text-[15px] font-bold text-elfia-ink">{t("Akses pantas", "Quick access")}</h2>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            <IconTile icon="heart" label={t("Kegemaran", "Wishlist")} href="/wishlist" badge={wishes.length} />
            <IconTile icon="clock-history" label={t("Jejak pesanan", "Track order")} href="/track" />
            <IconTile icon="pin" label={t("Alamat", "Address")} href="#details" />
            <IconTile icon="receipt" label={t("Polisi", "Policies")} href="/policies" />
          </div>
        </section>

        {/* member benefits — every line here is a thing the shop really does */}
        <section className="mt-6 lg:hidden">
          <h2 className="mb-3 text-[15px] font-bold text-elfia-ink">{t("Kelebihan ahli", "Member benefits")}</h2>
          <div className="space-y-2.5">
            {freeAbove && (
              <div className="flex items-start gap-3 rounded-2xl border border-elfia-line bg-white p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
                  <Icon name="ticket" size={18} />
                </span>
                <div>
                  <p className="text-sm font-semibold text-elfia-ink">{t(`Penghantaran percuma untuk pesanan melebihi ${freeAbove}`, `Free delivery above ${freeAbove}`)}</p>
                  <p className="mt-0.5 text-xs text-elfia-muted">{t("Diberi secara automatik semasa membuat pesanan — tiada kod untuk diingat.", "Applied automatically at checkout — no code to remember.")}</p>
                </div>
              </div>
            )}
            <div className="flex items-start gap-3 rounded-2xl border border-elfia-line bg-white p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
                <Icon name="bell" size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-elfia-ink">{t("Makluman stok semula", "Restock alerts")}</p>
                <p className="mt-0.5 text-xs text-elfia-muted">
                  {t("Warna sudah habis dijual? Sertai senarainya di halaman produk dan kami WhatsApp anda dahulu apabila ia ada semula.", "Sold out shade? Join its list on the product page and we WhatsApp you first when it returns.")}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-elfia-line bg-white p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
                <Icon name="gift" size={18} />
              </span>
              <div>
                <p className="text-sm font-semibold text-elfia-ink">{t("Semuanya di satu tempat", "Everything in one place")}</p>
                <p className="mt-0.5 text-xs text-elfia-muted">
                  {t("Alamat anda diisi terus dalam pesanan seterusnya, dan setiap pesanan ada di sini pada mana-mana peranti.", "Your address fills in your next checkout, and every order stays here on any device.")}
                </p>
              </div>
            </div>
            {showWa && (
              <a href={waLink(digits, t("Hai ELFIA! Saya ada soalan — ", "Hi ELFIA! I have a question — "))} target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-elfia-line bg-white p-4">
                <span className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-elfia-veil text-elfia-deep">
                    <Icon name="spark" size={18} />
                  </span>
                  <span className="text-sm font-semibold text-elfia-ink">{t("Tanya kami di WhatsApp", "Talk to us on WhatsApp")}</span>
                </span>
                <Icon name="chevron" size={16} className="text-elfia-muted" />
              </a>
            )}
          </div>
        </section>

        {/* An order placed as a guest is added here the same way /track proves
            it: order number plus the phone that placed it. Never claimed
            automatically — that would hand one customer another's history. */}
        <div className="mt-6 min-w-0 lg:col-start-1 lg:mt-0">
        {!claiming && (
          <button type="button" onClick={() => setClaiming(true)} className={`hidden text-sm lg:inline ${quiet}`}>{t("Tambah pesanan terdahulu", "Add an earlier order")}</button>
        )}
        <form onSubmit={claimOrder} className={`rounded-2xl border border-elfia-line bg-white p-5 ${claiming ? "" : "lg:hidden"}`}>
          <p className="text-sm font-semibold text-elfia-ink">{t("Tambah pesanan terdahulu", "Add an earlier order")}</p>
          <p className="mt-0.5 text-xs text-elfia-muted">{t("Pernah buat pesanan sebelum mendaftar? Tambahkannya dengan nombor pesanan dan nombor telefon yang anda guna.", "Ordered before you signed up? Add it with its order number and the phone you used.")}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <input className={`${inputClass} font-mono uppercase`} placeholder="ELF-200826-6" maxLength={40} required
              value={claim.order_number} onChange={(e) => setClaim((c) => ({ ...c, order_number: e.target.value }))} />
            <input className={inputClass} placeholder="012 345 6789" maxLength={40} inputMode="tel" required
              value={claim.phone} onChange={(e) => setClaim((c) => ({ ...c, phone: e.target.value }))} />
          </div>
          <button type="submit" className={`${btnGhost} mt-3`}>{t("Tambah pesanan", "Add order")}</button>
          {claimMsg && <p role="status" className="mt-2 text-xs font-medium text-elfia-body">{claimMsg}</p>}
        </form>
        </div>

        {/* details */}
        <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-2">
        <section id="details" className="mt-8 scroll-mt-24 lg:mt-0">
          <div className="lg:flex lg:items-baseline lg:justify-between lg:gap-4">
            <h2 className="text-[15px] font-bold text-elfia-ink">{t("Maklumat anda", "Your details")}</h2>
            <button type="button" onClick={() => { if (editing) cancelEdit(); else { setSaved(""); setEditing(me); } }} aria-expanded={Boolean(editing)}
              className={`hidden text-sm lg:inline ${quiet}`}>{editing ? t("Batal", "Cancel") : t("Ubah", "Edit")}</button>
          </div>
          {!editing && (
            <div className="mt-2 hidden space-y-1 text-sm break-words text-elfia-body lg:block">
              <p className="font-semibold text-elfia-ink">{me.name}</p>
              {me.phone && <p>{me.phone}</p>}
              <p className={me.address ? "whitespace-pre-line" : "text-elfia-muted"}>{me.address || t("Belum ada alamat penghantaran.", "No delivery address yet.")}</p>
              {saved && <p role="status" className="text-xs font-medium text-emerald-700">{saved}</p>}
            </div>
          )}
          <p className="mt-0.5 text-xs text-elfia-muted lg:hidden">{t("Maklumat ini diisi secara automatik dalam pesanan seterusnya.", "These fill in your next checkout automatically.")}</p>
          <form onSubmit={saveProfile} className={`mt-3 rounded-2xl border border-elfia-line bg-white p-5 ${editing ? "" : "lg:hidden"}`}>
            <label className="block">
              <span className={labelClass}>{t("Nama", "Name")}</span>
              <input className={inputClass} value={me.name} maxLength={120}
                onChange={(e) => setMe({ ...me, name: e.target.value })} />
            </label>
            <label className="mt-4 block">
              <span className={labelClass}>{t("Telefon / WhatsApp", "Phone / WhatsApp")}</span>
              <input className={inputClass} value={me.phone ?? ""} maxLength={40} inputMode="tel"
                onChange={(e) => setMe({ ...me, phone: e.target.value })} />
            </label>
            <div className="mt-4">
              <AddressFields value={parts} onChange={changeAddress} errors={addrErrors} optional
                oldText={me.address && !parseAddress(me.address) ? me.address : null} />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <button type="submit" className={btnClass} disabled={busy}>{busy ? t("Menyimpan…", "Saving…") : t("Simpan maklumat", "Save details")}</button>
              {saved && <span className="text-xs font-medium text-emerald-700">{saved}</span>}
            </div>
          </form>
        </section>

        {/* v1.3.0 — PDPA marketing consent, owned by the customer. */}
        <div className="mt-4 rounded-2xl border border-elfia-line bg-white p-5 lg:mt-6 lg:border-0 lg:border-t lg:bg-transparent lg:px-0 lg:pb-0">
          <label className="flex items-start gap-2.5">
            <input type="checkbox" checked={Boolean(me.marketing)} onChange={(e) => void toggleMarketing(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-elfia-line accent-elfia-deep" />
            <span className="text-xs leading-relaxed text-elfia-body">
              <span className="block text-sm font-semibold text-elfia-ink">{t("Berita & promosi", "News & promotions")}</span>
              {t("Terima berita dan tawaran ELFIA. Nyahtanda untuk berhenti — berkuat kuasa serta-merta.",
                "Receive ELFIA news and offers by WhatsApp or email. Untick to stop — it takes effect immediately.")}
            </span>
          </label>
        </div>
        </div>
      </div>
    </main>
  );
}

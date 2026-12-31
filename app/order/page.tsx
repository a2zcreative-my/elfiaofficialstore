"use client";

/** Order page — /order?t=<token>. The token is the customer's key: shown
    once after checkout, safe to bookmark, and findable again at /track.

    v0.9.0 — the timeline shows WHEN each step happened, from the order's own
    history (`order_events`), plus a courier tracking link once it ships. A
    step with no recorded time is drawn as still to come, never given a
    made-up one.

    v1.58.0 — one job at a time ("make it minimalist and suitable for Web and
    Mobile, friendly, and a guideline for customer"). The heading says what to
    do now, the total appears once, and the chosen payment method opens its own
    three steps. Web: paying on the left, the order on the right. Phone: one
    column, with Pay always at the bottom of the screen.

    The payment list only ever offers what the shop can actually take:
      · FPX online banking — appears when the Worker reports gateway:true,
        i.e. the Bayarcash secrets are set. One tap creates the payment.
      · DuitNow QR and Boost PayFlex — the same, each when the Worker lists
        it in gateway_methods (v1.57.0).
      · Bank transfer + receipt — only when nothing online is on, or the
        customer has already sent a receipt (v1.59.0).
    Nothing else is drawn. An e-wallet logo on a page that cannot take an
    e-wallet is a promise the shop would have to break. */
import { AddressFields, focusFirstError } from "./../address-fields";
import { EMPTY_ADDRESS, checkAddress, parseAddress, type AddressErrors, type AddressParts } from "@/lib/address";
import { currentBrowser, escapeHatch, type InAppBrowser } from "@/lib/in-app-browser";
import type { Bi, Lang, Say } from "@/lib/lang";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import Link from "next/link";

import { accountDigits, btnClass, btnGhost, cardClass, fmtRM, fmtWhen, refillCart, type OrderEvent, type OrderView } from "@/lib/config";

import { useLang } from "./../lang";
import { Icon, Skel, SkelText } from "./../ui";

type OnlineMethod = "fpx" | "duitnow_qr" | "boost_payflex";
/** The online ways to pay and, for each, what the customer does. The keys are
    the Worker's (CHANNELS in bayarcash.ts). `phone` replaces the steps on a
    small screen, where nobody can scan the code they are looking at. */
const BACK: Bi = { ms: "Kembali ke halaman ini. Bayaran disahkan secara automatik.", en: "Return to this page. We confirm it by itself." };
const ONLINE: { id: OnlineMethod; title: Bi; hint?: Bi; steps: Bi[]; phone?: Bi[]; note?: Bi }[] = [
  { id: "fpx", title: { ms: "Perbankan dalam talian (FPX)", en: "Online banking (FPX)" },
    steps: [
      { ms: "Tekan Bayar dan pilih bank anda.", en: "Press Pay and choose your bank." },
      { ms: "Log masuk dan luluskan bayaran.", en: "Log in and approve the payment." }, BACK] },
  { id: "duitnow_qr", title: { ms: "DuitNow QR", en: "DuitNow QR" }, hint: { ms: "aplikasi bank atau e-wallet", en: "bank app or e-wallet" },
    steps: [
      { ms: "Tekan Bayar untuk membuka kod QR.", en: "Press Pay to open the QR code." },
      { ms: "Imbas dengan aplikasi bank atau e-wallet anda.", en: "Scan it with your bank app or e-wallet." }, BACK],
    phone: [
      { ms: "Tekan Bayar, kemudian simpan atau tangkap layar kod QR itu.", en: "Press Pay, then save or screenshot the QR code." },
      { ms: "Dalam aplikasi bank atau e-wallet anda, buka pengimbas dan pilih gambar itu.", en: "In your bank app or e-wallet, open the scanner and pick that picture." }, BACK] },
  { id: "boost_payflex", title: { ms: "Boost PayFlex", en: "Boost PayFlex" }, hint: { ms: "bayar kemudian", en: "pay later" },
    steps: [
      { ms: "Tekan Bayar untuk membuka Boost PayFlex.", en: "Press Pay to open Boost PayFlex." },
      { ms: "Ikut langkah Boost untuk meluluskannya.", en: "Follow Boost's steps to approve it." }, BACK],
    note: { ms: "Boost yang menentukan sama ada anda layak, dan termanya sendiri terpakai.", en: "Boost decides whether you qualify, and its own terms apply." } },
];

/** The way out of an app's browser. The English is in lib/in-app-browser.ts. */
const escapeHatchMs = (b: InAppBrowser): string =>
  b.platform === "ios" ? "Tekan ikon … atau kompas di penjuru halaman ini dan pilih “Open in Safari” (Buka dalam Safari), kemudian bayar dari situ."
  : b.platform === "android" ? "Tekan menu ⋮ di penjuru halaman ini dan pilih “Open in browser” (Buka dalam pelayar, iaitu Chrome), kemudian bayar dari situ."
  : "Buka halaman ini dalam pelayar web biasa anda, kemudian bayar dari situ.";

/** v1.4.0 (security audit C10) — a link is rendered only if it is really an
    https:// URL. The courier links are built server-side from a fixed map, so
    this is belt-and-braces; but an `href` is the one place where a stray
    `javascript:` value turns a displayed string into executed code, and the
    check costs nothing. Anything else renders as no link at all. */
function httpsOnly(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try { return new URL(raw).protocol === "https:" ? raw : null; } catch { return null; }
}

/** "3 hours 12 minutes" / "18 minutes" / "" once it has passed. */
function timeLeft(iso: string | null | undefined, t: Say): string {
  if (!iso) return "";
  const ms = Date.parse(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`) - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return "";
  const mins = Math.floor(ms / 60000);
  const h = Math.floor(mins / 60), m = mins % 60;
  if (h === 0) return t(`${m} minit`, `${m} minute${m === 1 ? "" : "s"}`);
  return t(`${h} jam${m ? ` ${m} minit` : ""}`,
    `${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} minute${m === 1 ? "" : "s"}` : ""}`);
}

/** The four stages a customer cares about, and the order status that starts each. */
const STAGES: Bi[] = [
  { ms: "Bayaran", en: "Payment" }, { ms: "Dibungkus", en: "Packing" },
  { ms: "Dihantar", en: "Shipped" }, { ms: "Diterima", en: "Delivered" },
];
const STAGE_OF: Record<string, number> = { pending_payment: 0, payment_review: 0, paid: 1, shipped: 2, completed: 3 };
function Stages({ status }: { status: string }) {
  const at = STAGE_OF[status] ?? 0;
  const { t } = useLang();
  return (
    <ol className="mt-5 flex gap-1.5" aria-label={t("Status pesanan", "Order progress")}>
      {STAGES.map((label, i) => (
        <li key={label.en} aria-current={i === at ? "step" : undefined}
          className={`flex-1 border-t-[3px] pt-1.5 text-xs ${i <= at ? "border-elfia-deep" : "border-elfia-blush"} ${
            i === at ? "font-semibold text-elfia-deep" : i < at ? "text-elfia-body" : "text-elfia-muted"}`}>
          {t(label)}{i < at && <span className="sr-only">{t(" (selesai)", " (done)")}</span>}
        </li>
      ))}
    </ol>
  );
}

/** When each step happened, from the order's own history. Never a made-up time. */
const HISTORY_LABEL: Record<string, Bi> = {
  pending_payment: { ms: "Pesanan dibuat", en: "Order placed" },
  payment_review: { ms: "Resit diterima", en: "Receipt received" },
  paid: { ms: "Bayaran disahkan", en: "Payment confirmed" },
  shipped: { ms: "Dihantar", en: "Shipped" },
  completed: { ms: "Diterima", en: "Delivered" },
};
/** The Worker stores its notes in English, because the owner's portal reads
    them. These are the ones it writes (recordOrderEvent in worker/src/index.ts);
    any other note is shown as it is. */
const NOTES_MS: [RegExp, string][] = [
  [/^Order placed$/, "Pesanan dibuat"],
  [/^Receipt uploaded — we are checking it$/, "Resit dimuat naik — kami sedang menyemaknya"],
  [/^Paid online — confirmed with the bank$/, "Dibayar dalam talian — disahkan dengan bank"],
  [/^Paid online \(FPX\) — confirmed with the bank$/, "Dibayar dalam talian (FPX) — disahkan dengan bank"],
  [/^Payment confirmed — we are packing your order$/, "Bayaran disahkan — kami sedang membungkus pesanan anda"],
  [/^Handed to the courier$/, "Diserahkan kepada kurier"],
  [/^Handed to the courier — tracking (.+)$/, "Diserahkan kepada kurier — nombor penjejakan $1"],
  [/^Tracking number updated - now (.+)$/, "Nombor penjejakan dikemas kini - kini $1"],
  [/^Delivered$/, "Diterima"],
  [/^Order cancelled$/, "Pesanan dibatalkan"],
  [/^Cancelled by the customer$/, "Dibatalkan oleh pelanggan"],
  [/^Released — payment was not received in time\. You are welcome to order again\.$/, "Dilepaskan — bayaran tidak diterima dalam tempohnya. Anda boleh membuat pesanan semula."],
  [/^Postage changed from (RM [\d.]+) to (RM [\d.]+) — new total (RM [\d.]+)$/, "Kos penghantaran diubah daripada $1 kepada $2 — jumlah baharu $3"],
  [/^Delivery address changed by the customer$/, "Alamat penghantaran diubah oleh pelanggan"],
  [/^Delivery details updated by the shop$/, "Maklumat penghantaran dikemas kini oleh kedai"],
  [/^Recorded before status history was kept$/, "Direkodkan sebelum sejarah status disimpan"],
];
function noteIn(note: string, lang: Lang): string {
  if (lang === "en") return note;
  const known = (s: string): string | null => {
    const hit = NOTES_MS.find(([re]) => re.test(s));
    return hit ? s.replace(...hit) : null;
  };
  /* An edit can leave two notes in one, joined with a full stop. */
  const parts = note.split(". ").map(known);
  return known(note) ?? (parts.includes(null) ? note : parts.join(". "));
}
function History({ events }: { events: OrderEvent[] }) {
  const { lang, t } = useLang();
  const seen = events.filter((e, i) => HISTORY_LABEL[e.status] && events.findIndex((x) => x.status === e.status) === i);
  if (seen.length === 0) return null;
  return (
    <div className={`${cardClass} p-5`}>
      <h2 className="text-sm font-semibold text-elfia-ink">{t("Sejarah pesanan", "Order history")}</h2>
      <ul className="mt-2 space-y-2 text-sm">
        {seen.map((e) => (
          <li key={e.status} className="flex justify-between gap-3">
            <span className="min-w-0 text-elfia-body">
              {t(HISTORY_LABEL[e.status]!)}
              {/* the note only earns its place when it says something the label does not */}
              {e.note && e.note !== HISTORY_LABEL[e.status]!.en && <span className="block text-xs text-elfia-muted">{noteIn(e.note, lang)}</span>}
            </span>
            <span className="shrink-0 text-xs leading-5 text-elfia-muted">{fmtWhen(e.created_at, lang)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The numbered guide inside the chosen payment method. */
function Guide({ steps, className = "" }: { steps: Bi[]; className?: string }) {
  const { t } = useLang();
  return (
    <ol className={`list-decimal space-y-1 pl-4 text-sm leading-relaxed text-elfia-body marker:text-elfia-muted ${className}`}>
      {steps.map((s) => <li key={s.en}>{t(s)}</li>)}
    </ol>
  );
}

/** One row in the payment-method list: a name, and its guide once chosen. */
function MethodRow({ id, checked, onSelect, title, hint, children }: {
  id: string; checked: boolean; onSelect: () => void; title: string; hint?: string; children: React.ReactNode;
}) {
  return (
    <div className="border-t border-elfia-line first-of-type:border-t-0">
      <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2.5">
        <input type="radio" name="pay-method" value={id} checked={checked} onChange={onSelect}
          className="h-4 w-4 shrink-0 accent-elfia-deep" />
        <span className={`text-sm text-elfia-ink ${checked ? "font-semibold" : ""}`}>
          {title}{hint && <span className="font-normal text-elfia-muted"> · {hint}</span>}
        </span>
      </label>
      {checked && <div className="pb-4 pl-7">{children}</div>}
    </div>
  );
}

/** The phone's Pay bar. It reports its own height, which grows with a message,
    so the footer and the floating buttons stay clear of it. */
function PayBar({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current, root = document.documentElement.style;
    if (!el) return;
    const tell = () => root.setProperty("--elfia-buybar", `${el.offsetHeight}px`);
    tell();
    const seen = new ResizeObserver(tell);
    seen.observe(el);
    return () => { seen.disconnect(); root.removeProperty("--elfia-buybar"); };
  }, []);
  return (
    <div ref={ref} className="above-tabbar fixed inset-x-0 z-30 border-t border-elfia-line bg-white px-4 py-2.5 lg:hidden">
      <div className="mx-auto max-w-xl">{children}</div>
    </div>
  );
}

const COLUMNS = "mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-6";
const textLink = "text-sm font-semibold text-elfia-deep underline underline-offset-4 disabled:opacity-50";

/** v1.44.0 — the order page's own shape while the order is on its way: the
    heading, the four stages, the payment list and the order beside it. Used
    both as the Suspense fallback and while the fetch runs, so the customer
    sees one shape from first paint to real page. */
function OrderSkeleton() {
  return (
    <main className="px-4 py-5 sm:px-6 sm:py-10" aria-busy="true">
      <div className="mx-auto w-full max-w-xl lg:max-w-5xl">
        <Skel className="h-8 w-56" />
        <Skel className="mt-2.5 h-3.5 w-64 max-w-full" />
        <div className="mt-5 flex gap-1.5">
          {STAGES.map((s) => (
            <div key={s.en} className="flex-1"><Skel className="h-[3px] w-full" /><Skel className="mt-2 h-3 w-14" /></div>
          ))}
        </div>
        <div className={COLUMNS}>
          <div className={`${cardClass} p-5`}>
            <Skel className="h-4 w-48" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="mt-5 flex items-center gap-3">
                <Skel className="h-4 w-4 shrink-0 rounded-full" /><Skel className="h-3.5 w-40" />
              </div>
            ))}
          </div>
          <div className={`${cardClass} p-5`}>
            <Skel className="h-4 w-24" />
            <div className="mt-4 flex justify-between"><Skel className="h-3.5 w-36" /><Skel className="h-3.5 w-14" /></div>
            <div className="mt-3 flex justify-between"><Skel className="h-5 w-14" /><Skel className="h-5 w-20" /></div>
            <SkelText lines={2} className="mt-6" />
          </div>
        </div>
      </div>
    </main>
  );
}

function OrderInner() {
  const { lang, t } = useLang();
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("t") ?? "";
  const [order, setOrder] = useState<OrderView | null | "missing">(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState("");
  /* Kept apart from uploadMsg on purpose — see payOnline below. */
  const [payMsg, setPayMsg] = useState("");
  const [method, setMethod] = useState<OnlineMethod | "transfer" | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    if (!token) { setOrder("missing"); return; }
    const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}`);
    if (!r.ok) { setOrder("missing"); return; }
    setOrder((await r.json()) as OrderView);
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  /* Pre-select the method the shop would rather have: FPX confirms itself in
     seconds, a transfer needs a human to read a receipt. Once a receipt is in,
     stay on the transfer: a big Pay button would invite paying twice. */
  useEffect(() => {
    if (order && order !== "missing" && method === null) {
      setMethod(order.config.gateway && order.status !== "payment_review" ? "fpx" : "transfer");
    }
  }, [order, method]);

  /* Re-render once a minute so the payment countdown stays honest. */
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  /* v0.7.0 — close the gap after an FPX payment. The gateway sends the payer
     straight back here while its server-to-server callback is still in
     flight (and that callback can be lost entirely). So we ask OUR worker to
     re-check with the gateway: the answer comes from an authenticated read
     of the payment intent, never from these URL parameters, which anyone
     could forge. Returning from a payment polls for ~15s; otherwise a single
     check on load is enough.
     v1.46.0 — Bayarcash. The return URL we give it carries `back=1`, and
     Bayarcash appends its own fields (transaction_id, status …) to it. */
  /* v1.14.0 — the RETURN JOURNEY.
   *
   * Everything up to the gateway worked; coming back did not. A customer who
   * cancelled at their bank, or whose payment failed, landed on a page that
   * looked exactly as it had before they left: same Pay button, no
   * acknowledgement, no explanation. The old code polled for eighteen
   * seconds and then went quiet whatever the answer, so "it worked",
   * "it failed" and "the bank is slow" were all rendered as silence.
   *
   * These three are now separate outcomes with separate screens, because
   * they need different things from the customer:
   *   checking  — the poll is running.
   *   slow      — the bank said paid, our authenticated re-query has not
   *               confirmed it yet. Do NOT ask them to pay again.
   *   declined  — no payment. Say so, say they were not charged, offer
   *               both ways forward.
   * Captured ONCE on first render: the parameters are then stripped from
   * the URL, so a refresh an hour later does not replay a stale outcome. */
  const [gwReturn] = useState(() => ({
    returned: params.has("back") || params.has("transaction_id") || params.has("status"),
    /* Bayarcash's own claim (status 3 = success). It is not proof — only the
       worker's authenticated re-query decides whether money moved — but it
       is the difference between "we are still confirming" and "that did not
       go through". */
    claimsPaid: params.get("status") === "3",
  }));
  const returnedFromGateway = gwReturn.returned;
  const [outcome, setOutcome] = useState<"none" | "checking" | "slow" | "declined">("none");
  const [recheck, setRecheck] = useState(0);
  const [checking, setChecking] = useState(false);

  /* Strip the gateway's fields from the address bar once they have been
     read. The customer's order link (t=…) stays shareable and a reload
     starts clean. */
  useEffect(() => {
    if (!gwReturn.returned || typeof window === "undefined") return;
    const u = new URL(window.location.href);
    let touched = false;
    for (const k of [...u.searchParams.keys()]) {
      if (k !== "t") { u.searchParams.delete(k); touched = true; }
    }
    if (touched) window.history.replaceState(null, "", u.toString());
  }, [gwReturn.returned]);
  useEffect(() => {
    if (!token || order === null || order === "missing") return;
    if (order.status !== "pending_payment" && order.status !== "payment_review") return;
    if (!order.config.gateway) return;
    let cancelled = false;
    let attempts = 0;
    /* Ten tries at 3s is thirty seconds. FPX usually answers in a few, but a
       slow bank on a busy evening takes longer than the eighteen seconds
       this used to allow — and giving up early is what made a successful
       payment look like a failed one. */
    const polling = returnedFromGateway || recheck > 0;
    const max = polling ? 10 : 1;
    setChecking(polling);
    if (polling) setOutcome("checking");
    const tick = async () => {
      if (cancelled) return;
      attempts += 1;
      try {
        const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}/verify-payment`, { method: "POST" });
        const j = (await r.json()) as { paid?: boolean; bill?: boolean };
        if (j.paid) { setChecking(false); setOutcome("none"); void load(); return; }
        /* v1.14.0 — no bill was ever created, so nothing is in flight and
           there is nothing to wait for. Waiting half a minute to say so
           just delays the truth. (An older worker omits `bill` entirely,
           and then the full poll runs as before.) */
        if (j.bill === false && polling) {
          setChecking(false);
          setOutcome(gwReturn.claimsPaid ? "slow" : "declined");
          return;
        }
      } catch { /* offline — try again, or settle below */ }
      if (attempts >= max) {
        setChecking(false);
        /* The two silences, separated. The gateway saying paid while our own
           authenticated read does not yet agree is a SLOW confirmation, not
           a failure — telling that customer to pay again risks charging
           them twice. */
        if (polling) setOutcome(gwReturn.claimsPaid ? "slow" : "declined");
        return;
      }
      setTimeout(() => void tick(), 3000);
    };
    void tick();
    return () => { cancelled = true; };
    // Runs once per status change, and again when the customer asks.
    // `load` is stable via useCallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, recheck, order === null || order === "missing" ? order : order.status]);

  /* Stage B (Bayarcash): visible only when the worker reports gateway:true.
     One tap -> the worker creates the payment intent -> the customer lands
     on Bayarcash's FPX page -> Bayarcash sends them back here and the
     verified callback flips the status to paid. */
  const [paying, setPaying] = useState(false);
  /* v1.52.1 — the payment page we asked the browser to open. Leaving is not
     guaranteed: an extension can stop it, the network can stall, and Back can
     restore this page exactly as it was left, button greyed out. Each used to
     end at "Opening secure payment…" for good. */
  const [payUrl, setPayUrl] = useState<string | null>(null);
  /* A refusal, and an opened payment page, belong to the method they came from. */
  const choose = (m: OnlineMethod | "transfer") => { if (m !== method) { setMethod(m); setPayMsg(""); setPayUrl(null); } };
  useEffect(() => {
    if (!paying || !payUrl) return;
    const t = setTimeout(() => setPaying(false), 6000);
    return () => clearTimeout(t);
  }, [paying, payUrl]);
  useEffect(() => {
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      setPaying(false);
      /* They may have paid before pressing Back, so ask before they can again. */
      void fetch(`/api/v1/orders/${encodeURIComponent(token)}/verify-payment`, { method: "POST" })
        .then(() => load()).catch(() => null);
    };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, [token, load]);
  /* v1.42.0 — read once, on the client only. Server rendering has no
     customer to warn, and `navigator` does not exist there. */
  const [browser, setBrowser] = useState<InAppBrowser>({ inApp: false, app: "", platform: "other" });
  useEffect(() => { setBrowser(currentBrowser()); }, []);
  const payOnline = async (via: OnlineMethod) => {
    setPaying(true); setPayMsg(""); setPayUrl(null);
    try {
      /* The shop tells the worker where the customer was standing. Not to
         change anything about the bill — to make the pattern countable, so
         "the gateway is broken" and "half our payers are inside TikTok" stop
         looking the same from the admin screen. */
      const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method: via, ...(browser.inApp ? { in_app: browser.app } : {}) }),
        signal: AbortSignal.timeout?.(20_000),
      });
      const j = (await r.json()) as { url?: string; error?: { message?: string } };
      const url = r.ok ? httpsOnly(j.url) : null;
      if (url) { setPayUrl(url); window.location.href = url; return; }
      /* v1.14.0 — its own message, shown inside the FPX row. This used to
         write into setUploadMsg, which renders at the BOTTOM of the bank
         transfer section: a customer who tapped Pay and got a gateway error
         saw nothing where they were looking, and an unexplained line under
         a different payment method further down the page. */
      setPayMsg(j.error?.message ?? t("Bayaran dalam talian tidak tersedia buat masa ini — sila cuba lagi dalam beberapa minit, atau WhatsApp kami.", "Online payment isn't available right now — please try again in a few minutes, or WhatsApp us."));
    } catch {
      setPayMsg(t("Kami tidak dapat membuka halaman bayaran. Semak sambungan internet anda dan cuba lagi.", "We couldn't reach the payment page. Check your connection and try again."));
    }
    setPaying(false);
  };

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) { setUploadMsg(t("Fail terlalu besar — maksimum 5 MB.", "File too large — maximum 5 MB.")); return; }
    setUploading(true); setUploadMsg("");
    const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}/receipt`, {
      method: "POST",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });
    setUploading(false);
    if (r.ok) { setUploadMsg(t("Resit diterima — kami akan sahkan sebentar lagi.", "Receipt received — we will confirm shortly.")); void load(); }
    else setUploadMsg(t("Muat naik gagal — sila cuba lagi atau WhatsApp resit kepada kami.", "Upload failed — please try again or WhatsApp us the receipt."));
  };

  /* v1.54.0 — a change of mind. Cancelling frees the pieces at once, so an
     order that is being CHANGED goes back into the cart in the same press. */
  const [askCancel, setAskCancel] = useState(false);
  const [busy, setBusy] = useState(false);
  const [changeMsg, setChangeMsg] = useState("");
  /* v1.56.0 — the address, until payment is confirmed and packing starts. */
  const [parts, setParts] = useState<AddressParts | null>(null);
  const [addrErrors, setAddrErrors] = useState<AddressErrors>({});
  const [addrMsg, setAddrMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const saveAddress = async (e: React.FormEvent<HTMLFormElement>, was: string) => {
    e.preventDefault();
    if (!parts) return;
    const bad = checkAddress(parts, lang);
    setAddrErrors(bad); setAddrMsg(null);
    if (Object.keys(bad).length) { focusFirstError(e.currentTarget); return; }
    setBusy(true);
    try {
      const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}/address`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ address_parts: parts, was }),
      });
      const j = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (r.ok) { setParts(null); setAddrMsg({ ok: true, text: t("Alamat dikemas kini.", "Address updated.") }); }
      else setAddrMsg({ ok: false, text: j?.error?.message ?? t("Alamat tidak dapat diubah. Sila cuba lagi.", "We couldn't change the address. Please try again.") });
      await load();   // also after a refusal: it may just have been paid
    } catch {
      setAddrMsg({ ok: false, text: t("Masalah rangkaian. Sila semak sambungan internet anda dan cuba lagi.", "Network problem. Please check your connection and try again.") });
    }
    setBusy(false);
  };
  const orderAgain = async (items: OrderView["items"]) => {
    const missing = await refillCart(items);
    if (missing === null) setChangeMsg(t("Kami tidak dapat mengisi troli anda sekarang. Sila tekan Pesan semula.", "We couldn't fill your cart just now. Please press Order again."));
    else if (missing.length === items.length) setChangeMsg(t("Maaf, semua barang ini tiada buat masa ini.", "Sorry, none of these items are available right now."));
    else if (missing.length > 0) setChangeMsg(t(`Sudah tiada: ${missing.join(", ")}. Yang lain ada dalam troli anda.`, `No longer available: ${missing.join(", ")}. The rest is in your cart.`));
    else router.push("/cart");
  };
  const cancelOrder = async (items: OrderView["items"] | null) => {
    setBusy(true); setChangeMsg("");
    try {
      const r = await fetch(`/api/v1/orders/${encodeURIComponent(token)}/cancel`, { method: "POST" });
      const j = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!r.ok) setChangeMsg(j?.error?.message ?? t("Pesanan tidak dapat dibatalkan. Sila cuba lagi.", "We couldn't cancel the order. Please try again."));
      else if (items) await orderAgain(items);
      setAskCancel(false);
      await load();   // also after a refusal: it may just have been paid
    } catch {
      setChangeMsg(t("Masalah rangkaian. Sila semak sambungan internet anda dan cuba lagi.", "Network problem. Please check your connection and try again."));
    }
    setBusy(false);
  };

  /* v1.44.0 — skeleton until the first fetch lands. */
  if (order === null) return <OrderSkeleton />;
  if (order === "missing") {
    return (
      <main className="px-6 py-16 text-center">
        <p className="text-sm text-elfia-muted">{t("Pesanan tidak dijumpai — semak pautan yang anda terima semasa membuat pesanan, atau cari semula di halaman jejak pesanan.", "Order not found — check the link from your checkout, or find it again on the track page.")}</p>
        <Link href="/track" className={`${btnClass} mt-4`}>{t("Cari pesanan saya", "Find my order")}</Link>
      </main>
    );
  }

  /* One Pay button for every online method: in the payment card on the web, in
     the bar at the bottom of the screen on a phone. Whatever it has to say is
     beside it, so it is never off-screen.
     v1.14.0 — Pay is UNAVAILABLE while a payment might
      already have been made. Two cases:
        checking — the poll is still running, and a tap here
                   creates a second bill for an order that
                   may be about to confirm.
        slow     — the bank has said paid. The panel above
                   tells this customer not to pay again;
                   leaving a live Pay button under that
                   sentence is an invitation to be charged
                   twice, and the sentence is only worth as
                   much as the button agrees with it.
      WhatsApp stays available in both cases, which is
      the escape hatch if something really has gone wrong. */
  const payNow = (via: OnlineMethod) => (
    <>
      {payUrl && !paying && !checking && outcome !== "slow" && (
        <div className="mb-2.5 bg-elfia-veil px-3 py-2.5 text-xs leading-relaxed text-elfia-deep">
          <p className="font-medium">{t("Halaman bayaran tidak terbuka? Buka di sini. Jika anda sudah membayar, jangan bayar sekali lagi.", "Payment page didn't open? Open it here. If you have already paid, don't pay again.")}</p>
          <a href={payUrl} className="mt-1 inline-block py-1.5 text-sm font-semibold underline underline-offset-2">{t("Buka halaman bayaran", "Open payment page")}</a>
        </div>
      )}
      {payMsg && (
        <p role="status" className="mb-2.5 bg-elfia-veil px-3 py-2 text-xs leading-relaxed font-medium text-elfia-deep">{payMsg}</p>
      )}
      <button type="button" onClick={() => void payOnline(via)}
        disabled={paying || checking || outcome === "slow"} className={`${btnClass} w-full`}>
        {checking ? t("Mengesahkan bayaran terakhir anda…", "Confirming your last payment…")
          : outcome === "slow" ? t("Bayaran sudah diterima — sedang disahkan", "Payment already received — confirming")
          : paying ? t("Membuka halaman bayaran selamat…", "Opening secure payment…")
          : outcome === "declined" ? t(`Cuba lagi — bayar ${fmtRM(order.total_cents)}`, `Try again — pay ${fmtRM(order.total_cents)}`)
          : t(`Bayar ${fmtRM(order.total_cents)}`, `Pay ${fmtRM(order.total_cents)}`)}
      </button>
    </>
  );

  const cancelled = order.status === "cancelled";
  const awaitingPayment = order.status === "pending_payment" || order.status === "payment_review";
  const waUrl = (text: string) => `https://wa.me/${order.config.whatsapp_digits}?text=${encodeURIComponent(text)}`;
  const waText = encodeURIComponent(t(`Hai ELFIA! Pesanan saya ${order.order_number} — `, `Hi ELFIA! My order ${order.order_number} — `));
  const pieces = order.items.reduce((n, i) => n + i.qty, 0);
  const left = timeLeft(order.expires_at, t);
  const online = ONLINE.filter((m) => order.config.gateway && (m.id === "fpx" || order.config.gateway_methods?.includes(m.id)));
  /* v1.59.0 — the owner: "remove Bank Transfer since there is a QR Payment".
     It stays for an order whose receipt is already in, and as the only way to
     pay when nothing online is on. */
  const showTransfer = online.length === 0 || order.status === "payment_review";
  const chosen = online.find((m) => m.id === method);

  /* What to do now, in one line and one sentence. */
  const [title, lead]: [string, React.ReactNode] =
    cancelled ? [t("Pesanan ini telah dibatalkan", "This order was cancelled"), t("Anda boleh pesan barang yang sama semula, atau WhatsApp kami jika anda tidak menjangkakan perkara ini.", "You can order the same items again, or WhatsApp us if you did not expect this.")]
    : order.status === "completed" ? [t("Diterima", "Delivered"), t("Kami harap anda menyukainya.", "We hope you love it.")]
    : order.status === "shipped" ? [t("Pesanan anda dalam perjalanan", "Your order is on its way"), t("Ikuti bungkusan anda dengan nombor penjejakan di bawah.", "Follow the parcel with the tracking number below.")]
    : order.status === "paid" ? [t("Kami sedang membungkus pesanan anda", "We're packing your order"), t("Bayaran disahkan, terima kasih. Anda akan terima nombor penjejakan di WhatsApp.", "Payment confirmed, thank you. You'll get a tracking number on WhatsApp.")]
    : outcome === "checking" ? [t("Mengesahkan bayaran anda", "Confirming your payment"), null]
    : outcome === "slow" ? [t("Kami sedang menyemak bayaran anda", "We're verifying your payment"), null]
    : order.status === "payment_review" ? [t("Kami sedang menyemak resit anda", "We're checking your receipt"), t("Kami semak secara manual, biasanya dalam beberapa jam. Anda tidak perlu buat apa-apa lagi.", "We check by hand, usually within a few hours. There is nothing more to do.")]
    : [t("Bayar pesanan anda", "Pay for your order"),
      /* The hold is real: the cron cancels the order and puts the stock back,
         so the customer is told plainly. */
      !order.expires_at ? t("Pilih cara bayaran dan kami mula membungkus.", "Choose how to pay and we start packing.")
        : left ? t(<>Bayar dalam masa <span className="font-semibold text-elfia-ink">{left}</span> (sebelum {fmtWhen(order.expires_at, lang)}) supaya barang anda terus disimpan.</>,
          <>Pay within <span className="font-semibold text-elfia-ink">{left}</span> (by {fmtWhen(order.expires_at, lang)}) to keep your pieces.</>)
        : t("Tempoh bayaran pesanan ini sudah tamat dan pesanan boleh dilepaskan bila-bila masa. Bayar sekarang, atau WhatsApp kami dan kami akan simpankannya.", "This order is past its payment window and may be released at any moment. Pay now, or WhatsApp us and we will hold it.")];

  const changeNote = changeMsg && (
    <p role="status" className="mt-3 bg-elfia-veil px-3 py-2.5 text-xs leading-relaxed font-medium text-elfia-deep">
      {changeMsg}{" "}
      {cancelled && <Link href="/cart" className="underline underline-offset-2">{t("Pergi ke troli", "Go to cart")}</Link>}
    </p>
  );

  /* Drawn once per screen size: beside the payment on the web, folded above it
     on a phone. */
  const items = (
    <>
      {order.items.map((it, i) => (
        <div key={i} className="flex justify-between gap-3 py-1 text-sm">
          <span className="min-w-0 text-elfia-body">{it.name} × {it.qty}</span>
          <span className="shrink-0 tabular-nums">{fmtRM(it.price_cents * it.qty)}</span>
        </div>
      ))}
      <div className="flex justify-between py-1 text-sm">
        <span className="text-elfia-body">{t("Penghantaran", "Delivery")}</span>
        <span className="tabular-nums">{order.shipping_cents === 0 ? t("PERCUMA", "FREE") : fmtRM(order.shipping_cents)}</span>
      </div>
    </>
  );

  return (
    <main className="px-4 py-5 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-xl lg:max-w-5xl">
        <h1 className="text-2xl font-bold text-elfia-deep sm:text-3xl">{title}</h1>
        {lead && <p className="mt-1.5 text-sm leading-relaxed text-elfia-body">{lead}</p>}
        <p className="mt-1 text-xs text-elfia-muted">{order.order_number} · {t(`dibuat ${fmtWhen(order.created_at, lang)}`, `placed ${fmtWhen(order.created_at, lang)}`)}</p>
        {!cancelled && <Stages status={order.status} />}

        <div className={COLUMNS}>
          {/* ---- the one thing to do now ---- */}
          <div className="min-w-0 space-y-4">
            {cancelled && (
              <div className={`${cardClass} p-5`}>
              <button type="button" className={`${btnClass} w-full`} disabled={busy}
                onClick={() => { setBusy(true); setChangeMsg(""); void orderAgain(order.items).finally(() => setBusy(false)); }}>
                {busy ? t("Mengisi troli anda…", "Filling your cart…") : t("Pesan semula", "Order again")}
              </button>
                {changeNote}
              </div>
            )}

            {/* ---- coming back from the bank (v1.14.0) ----
                One of three, never nothing: a failed payment and a successful
                one must never look identical. */}
            {awaitingPayment && (
              <>
            {outcome === "checking" && (
              <div className="flex items-start gap-3 rounded-2xl border border-elfia-line bg-white p-4">
                {/* v1.44.0 — a pulsing dot, not a spinner: the same beat as
                    every skeleton on the shop, so "still working" looks the
                    same everywhere. */}
                <span aria-hidden className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-elfia-deep" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-elfia-ink">{t("Mengesahkan bayaran anda dengan bank…", "Confirming your payment with the bank…")}</p>
                  <p className="mt-1 text-xs leading-relaxed text-elfia-body">
                    {t("Biasanya mengambil masa beberapa saat. Biarkan halaman ini terbuka — ia dikemas kini sendiri. Sila jangan bayar sekali lagi semasa proses ini berjalan.",
                      "This usually takes a few seconds. Keep this page open — it updates by itself. Please don't pay again while this is running.")}
                  </p>
                </div>
              </div>
            )}

            {/* The bank says paid; our own check has not caught up. The one
                thing this screen must NOT do is offer to take the money
                again. */}
            {outcome === "slow" && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <Icon name="clock" size={16} className="shrink-0" />
                  {t("Bank anda telah mengesahkan bayaran — kami masih menyemaknya", "Your bank confirmed the payment — we're still verifying it")}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-amber-900/90">
                  {t(<>Kadangkala bayaran mengambil masa beberapa minit untuk sampai kepada kami. <span className="font-semibold">Jangan bayar
                  sekali lagi</span> — nanti anda dicaj dua kali. Kami sendiri menyemak dengan bank, dan halaman ini dikemas kini
                  sebaik sahaja bayaran disahkan. Sementara itu, pesanan anda tetap disimpan.</>,
                  <>Payments occasionally take a few minutes to reach us. <span className="font-semibold">Do not pay
                  again</span> — you would be charged twice. We check with the bank ourselves, and this page updates
                  the moment it clears. Your order is held in the meantime.</>)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setRecheck((n) => n + 1)} disabled={checking}
                    className="inline-flex h-10 items-center rounded-full bg-white px-4 text-xs font-semibold text-elfia-deep ring-1 ring-amber-300 disabled:opacity-50">
                    {checking ? t("Menyemak…", "Checking…") : t("Semak semula", "Check again")}
                  </button>
                  <a className="inline-flex h-10 items-center rounded-full bg-[#25D366] px-4 text-xs font-semibold text-white" rel="noopener"
                    href={`https://wa.me/${order.config.whatsapp_digits}?text=${waText}`}>
                    {t("Hantar resit kepada kami", "Send us the receipt")}
                  </a>
                </div>
              </div>
            )}

            {/* No payment happened. Cancelling at the bank is ordinary, so
                this is not styled as an error — but it must be UNAMBIGUOUS,
                and it must say the words "you have not been charged". */}
            {outcome === "declined" && (
              <div className="rounded-2xl border border-elfia-line bg-white p-4">
                <p className="text-sm font-semibold text-elfia-ink">{t("Bayaran itu tidak berjaya", "That payment didn't go through")}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-elfia-body">
                  {t(<><span className="font-semibold text-elfia-ink">Anda tidak dicaj.</span> Bayaran itu
                  dibatalkan atau ditolak oleh bank anda — perkara ini biasa berlaku, dan tiada masalah dengan pesanan anda.</>,
                  <><span className="font-semibold text-elfia-ink">You have not been charged.</span> The payment was
                  cancelled or your bank turned it down — it happens, and nothing is wrong with your order.</>)}
                  {order.expires_at && left
                    ? t(<> Barang anda masih disimpan selama <span className="font-semibold">{left}</span> lagi.</>,
                      <> Your pieces are still held for <span className="font-semibold">{left}</span>.</>)
                    : null}
                </p>
                <p className="mt-2.5 text-xs font-medium text-elfia-body">{t("Cuba lagi di bawah, atau pilih cara bayaran lain.", "Try again below, or choose another way to pay.")}</p>
                <button type="button" onClick={() => setRecheck((n) => n + 1)} disabled={checking}
                  className="mt-3 text-xs font-semibold text-elfia-deep underline underline-offset-2 disabled:opacity-50">
                  {checking ? t("Menyemak…", "Checking…") : t("Saya sudah bayar — semak semula", "I did pay — check again")}
                </button>
              </div>
            )}

              </>
            )}

            {awaitingPayment && (
              <>
                <details className={`${cardClass} group lg:hidden`}>
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="flex items-center gap-1.5 text-sm text-elfia-body">
                      {t(`${pieces} barang`, `${pieces} ${pieces === 1 ? "item" : "items"}`)}
                      <Icon name="chevron" size={14} strokeWidth={2} className="rotate-90 text-elfia-muted transition-transform group-open:-rotate-90" />
                    </span>
                    <span className="text-lg font-bold text-elfia-deep tabular-nums">{fmtRM(order.total_cents)}</span>
                  </summary>
                  <div className="border-t border-elfia-line px-5 py-3">{items}</div>
                </details>

                <section className={`${cardClass} p-5`}>
                  <h2 className="mb-1.5 text-base font-semibold text-elfia-ink">
                    {outcome === "checking" || outcome === "slow" ? t("Hanya jika bayaran anda tidak berjaya", "Only if your payment didn't go through")
                      : order.status === "payment_review" ? t("Hantar resit baharu, atau bayar dengan cara lain", "Send a new receipt, or pay another way") : t("Bagaimana anda mahu bayar?", "How would you like to pay?")}
                  </h2>
                  {online.map((m) => (
                    <MethodRow key={m.id} id={m.id} title={t(m.title)} hint={m.hint && t(m.hint)} checked={method === m.id} onSelect={() => choose(m.id)}>
                      {m.id === "fpx" && (
                        <>
                  {/* v1.42.0 — the warning that saves the customer two
                      minutes and a failed login. Malaysian banks refuse to
                      run inside an app's embedded browser: Maybank2u answers
                      "You have been logged out. Access denied." Most of this
                      shop's customers arrive by tapping a TikTok link, so
                      most of them meet this. It warns, never blocks — the
                      detection is a guess and some webviews do work. */}
                  {browser.inApp && (
                    <div className="mb-3 rounded-xl border border-elfia-rose/40 bg-elfia-veil px-3 py-2.5">
                      <p className="text-xs font-semibold text-elfia-deep">
                        {t(`Anda sedang melayari dalam ${browser.app === "an app" ? "sebuah aplikasi" : browser.app}`, `You are browsing inside ${browser.app}`)}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-elfia-body">
                        {t(`Bank menyekat perbankan dalam talian di dalam pelayar aplikasi, jadi halaman bayaran mungkin memaparkan “access denied” walaupun anda menaip dengan betul. ${escapeHatchMs(browser)}`,
                          `Banks block online banking inside app browsers, so the payment page may say “access denied” however carefully you type. ${escapeHatch(browser)}`)}
                      </p>
                      {online.some((m) => m.id === "duitnow_qr") && (
                        <p className="mt-1.5 text-xs leading-relaxed text-elfia-body">
                          {t("Atau pilih DuitNow QR di bawah. Tidak perlu log masuk bank di halaman ini.", "Or choose DuitNow QR below. It needs no bank login on this page.")}
                        </p>
                      )}
                    </div>
                  )}
                        </>
                      )}
                      <Guide steps={m.steps} className={m.phone ? "hidden lg:block" : ""} />
                      {m.phone && <Guide steps={m.phone} className="lg:hidden" />}
                      {m.note && <p className="mt-2 text-xs leading-relaxed text-elfia-muted">{t(m.note)}</p>}
                    </MethodRow>
                  ))}

                  {showTransfer && <MethodRow id="transfer" title={t("Pindahan bank", "Bank transfer")} hint={t("hantar resit", "send a receipt")} checked={method === "transfer"} onSelect={() => choose("transfer")}>
                    <Guide steps={[
                      { ms: `Pindahkan ${fmtRM(order.total_cents)} ke akaun di bawah.`, en: `Transfer ${fmtRM(order.total_cents)} to the account below.` },
                      { ms: `Guna ${order.order_number} sebagai rujukan bayaran.`, en: `Use ${order.order_number} as the payment reference.` },
                      { ms: "Muat naik resit anda. Kami sahkan secara manual, biasanya dalam beberapa jam.", en: "Upload your receipt. We confirm by hand, usually within a few hours." },
                    ]} />
                {/* v1.12.3 — the line is read in full, but Copy hands over
                    the ACCOUNT NUMBER alone. Since the bank name was added
                    the line is a sentence, and a sentence pasted into a
                    banking app's account field is refused. accountDigits()
                    falls back to null on a line with no plausible number,
                    and then Copy behaves as it always did. */}
                <div className="mt-3 flex items-center gap-2 bg-elfia-cream px-3 py-2.5">
                  <span className="min-w-0 flex-1 font-mono text-sm font-semibold break-words text-elfia-ink">{order.config.bank_line}</span>
                  <button type="button"
                    onClick={() => {
                      const toCopy = accountDigits(order.config.bank_line) ?? order.config.bank_line;
                      void navigator.clipboard?.writeText(toCopy).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
                    }}
                    className="shrink-0 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold text-elfia-deep ring-1 ring-elfia-line">
                    {copied ? t("Disalin", "Copied") : accountDigits(order.config.bank_line) ? t("Salin nombor", "Copy number") : t("Salin", "Copy")}
                  </button>
                </div>
                    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2.5">
                      <label className={`${btnClass} cursor-pointer`}>
                        {uploading ? t("Memuat naik…", "Uploading…") : order.receipt_uploaded ? t("Ganti resit", "Replace receipt") : t("Muat naik resit", "Upload receipt")}
                        <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="sr-only"
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
                      </label>
                      <a className={textLink} rel="noopener" href={`https://wa.me/${order.config.whatsapp_digits}?text=${waText}`}>{t("Hantar melalui WhatsApp", "Send on WhatsApp")}</a>
                    </div>
                    {uploadMsg && <p role="status" className="mt-2.5 text-xs font-medium text-elfia-deep">{uploadMsg}</p>}
                  </MethodRow>}

                  {chosen && (
                    <>
                      <div className="mt-1 hidden lg:block">{payNow(chosen.id)}</div>
                      <p className="flex items-center gap-1.5 text-xs text-elfia-muted lg:mt-3 lg:justify-center">
                        <Icon name="shield" size={14} className="shrink-0 text-elfia-rose" />
                        {t("Anda bayar di halaman selamat Bayarcash, kemudian kembali ke sini.", "You pay on Bayarcash's secure page, then come back here.")}
                      </p>
                    </>
                  )}
                </section>
              </>
            )}

            {(order.status === "shipped" || order.status === "completed") && order.tracking_no && (
              <div className={`${cardClass} p-5`}>
                <h2 className="text-sm font-semibold text-elfia-ink">{t("Nombor penjejakan", "Tracking number")}</h2>
                <p className="mt-1.5 font-mono text-lg font-semibold break-all text-elfia-deep">{order.tracking_no}</p>
                {order.tracking_courier && <p className="text-xs text-elfia-muted">{order.tracking_courier}</p>}
                {httpsOnly(order.tracking_url) && (
                  <a href={httpsOnly(order.tracking_url)!} target="_blank" rel="noopener noreferrer" className={`${btnClass} mt-4 w-full`}>{t("Jejak bungkusan", "Track parcel")}</a>
                )}
              </div>
            )}

            {/* the times repeat /shipping: change them there and here */}
            {order.status === "paid" && (
              <div className={`${cardClass} p-5`}>
                <h2 className="mb-2 text-sm font-semibold text-elfia-ink">{t("Langkah seterusnya", "What happens next")}</h2>
                <Guide steps={[
                  { ms: "Kami bungkus pesanan anda dalam 1–2 hari bekerja.", en: "We pack your order in 1–2 working days." },
                  { ms: "Anda terima nombor penjejakan di WhatsApp dan di halaman ini.", en: "You get a tracking number on WhatsApp and on this page." },
                  { ms: "Kurier biasanya mengambil masa 2–5 hari bekerja.", en: "The courier usually takes 2–5 working days." },
                ]} />
              </div>
            )}
            {/* v1.65.0 — the order made an account; only the emailed link opens it. */}
            {order.account_new && !cancelled && (
              <div className={`${cardClass} p-5`}>
                <h2 className="text-sm font-semibold text-elfia-ink">{t("Akaun ELFIA anda sudah sedia", "Your ELFIA account is ready")}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-elfia-body">
                  {t("Kami daftarkannya dengan emel anda, dan pesanan ini ada di dalamnya. Tetapkan kata laluan melalui pautan dalam emel pesanan anda, yang akan sampai dalam seminit dua.", "We made it from your email, and this order is in it. Set a password from the link in your order email, which comes in a minute or two.")}
                </p>
                <Link href="/account#link" className="mt-1 inline-block py-2 text-sm font-semibold text-elfia-deep underline underline-offset-4">{t("Tidak terima emel? Dapatkan pautan baharu", "No email? Get a new link")}</Link>
              </div>
            )}
            {!awaitingPayment && <History events={order.events ?? []} />}
          </div>

          {/* ---- the order itself ---- */}
          <aside className={`${cardClass} min-w-0 divide-y divide-elfia-line px-5`}>
            <div className={`py-5 ${awaitingPayment ? "hidden lg:block" : ""}`}>
              <h2 className="mb-1.5 text-sm font-semibold text-elfia-ink">{t("Pesanan anda", "Your order")}</h2>
              {items}
              <div className="mt-2 flex items-baseline justify-between border-t border-elfia-line pt-3">
                <span className="text-sm font-semibold text-elfia-ink">{t("Jumlah", "Total")}</span>
                <span className="text-xl font-bold text-elfia-deep tabular-nums">{fmtRM(order.total_cents)}</span>
              </div>
            </div>

            <div className="py-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-elfia-ink">{t("Hantar kepada", "Deliver to")}</h2>
                {awaitingPayment && !parts && (
                  <button type="button" className={`${textLink} -my-3 py-3`}
                    onClick={() => { setAddrMsg(null); setAddrErrors({}); setParts(parseAddress(order.address) ?? EMPTY_ADDRESS); }}>
                    {t(<>Ubah<span className="sr-only"> alamat</span></>, <>Change<span className="sr-only"> address</span></>)}
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-sm leading-relaxed break-words text-elfia-body">
                {order.customer_name} · {order.phone}<br />{order.address.split(/\s*\n\s*/).filter(Boolean).join(", ")}
              </p>
              {awaitingPayment && parts && (
            <form className="mt-4 border-t border-elfia-line pt-4" noValidate onSubmit={(e) => void saveAddress(e, order.address)}>
              <AddressFields value={parts} errors={addrErrors} oldText={parseAddress(order.address) ? null : order.address}
                onChange={(next) => { setParts(next); if (Object.keys(addrErrors).length) setAddrErrors(checkAddress(next, lang)); }} />
              <button type="submit" className={`${btnClass} mt-4 w-full`} disabled={busy}>{busy ? t("Menyimpan…", "Saving…") : t("Simpan alamat", "Save address")}</button>
              <button type="button" className="mt-1 h-11 w-full text-sm font-semibold text-elfia-deep underline underline-offset-2"
                disabled={busy} onClick={() => { setParts(null); setAddrMsg(null); }}>
                {t("Kekalkan alamat sekarang", "Keep the current address")}
              </button>
            </form>
              )}
              {addrMsg && <p role="status" className={`mt-3 text-xs font-medium ${addrMsg.ok ? "text-emerald-700" : "text-red-700"}`}>{addrMsg.text}</p>}
            </div>

            {/* ---- changed your mind? (v1.54.0) ----
                Hidden while a payment may be on its way: cancelling then would
                leave the customer waiting for a refund. */}
            <div className="py-5">
              {order.status === "pending_payment" && outcome !== "slow" && !checking && (askCancel ? (
                <div className="mb-4">
                  <p className="text-sm font-semibold text-elfia-ink">{t("Batal atau ubah pesanan ini?", "Cancel or change this order?")}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-elfia-body">
                  {t(`Kedua-dua pilihan akan membatalkan ${order.order_number}. Jika anda sudah menghantar wang kepada kami, jangan batalkan pesanan ini, sebaliknya WhatsApp resit kepada kami.`,
                    `Both choices cancel ${order.order_number}. If you have already sent us money, keep the order and WhatsApp us the receipt instead.`)}
                </p>
                <div className="mt-3 space-y-2">
                  <button type="button" className={`${btnClass} w-full`} disabled={busy} onClick={() => void cancelOrder(order.items)}>
                    {busy ? t("Sila tunggu…", "Please wait…") : t("Batal dan ubah dalam troli", "Cancel and edit in cart")}
                  </button>
                  <button type="button" className={`${btnGhost} w-full`} disabled={busy} onClick={() => void cancelOrder(null)}>
                    {t("Batalkan pesanan", "Cancel order")}
                  </button>
                  <button type="button" className="h-11 w-full text-sm font-semibold text-elfia-deep underline underline-offset-2"
                    disabled={busy} onClick={() => setAskCancel(false)}>
                    {t("Kekalkan pesanan", "Keep order")}
                  </button>
                </div>
                </div>
              ) : (
                <button type="button" className={`${textLink} -mt-3 block py-3`} onClick={() => { setChangeMsg(""); setAskCancel(true); }}>
                  {t("Batal atau ubah pesanan", "Cancel or change order")}
                </button>
              ))}
              {!cancelled && changeNote}
              <a className={`${textLink} -my-3 inline-block py-3`} rel="noopener noreferrer" target="_blank"
                href={waUrl(order.status === "paid" || order.status === "payment_review"
                  ? t(`Hai ELFIA! Saya ingin membatalkan atau mengubah pesanan saya ${order.order_number}.`, `Hi ELFIA! I would like to cancel or change my order ${order.order_number}.`)
                  : t(`Hai ELFIA! Pesanan saya ${order.order_number} — `, `Hi ELFIA! My order ${order.order_number} — `))}>
                {order.status === "paid" ? t("Salah alamat atau perlu ubah? WhatsApp kami", "Wrong address or need a change? WhatsApp us")
                  : order.status === "payment_review" ? t("Perlu batal atau ubah? WhatsApp kami", "Need to cancel or change? WhatsApp us")
                  : t("Perlukan bantuan? WhatsApp kami", "Need help? WhatsApp us")}
              </a>
            </div>
          </aside>
        </div>

        <p className="mt-5 text-center text-xs text-elfia-muted">{t(`Simpan nombor pesanan anda, ${order.order_number}. Dengan nombor telefon anda, ia membuka semula halaman ini di Jejak pesanan.`,
          `Keep your order number, ${order.order_number}. With your phone number, it opens this page again under Track order.`)}</p>
      </div>

      {/* Phone: Pay stays in reach. Not drawn for a bank transfer, whose button
          is the upload. */}
      {awaitingPayment && chosen && (
        <PayBar>{payNow(chosen.id)}</PayBar>
      )}
    </main>
  );
}

export default function OrderPage() {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderInner />
    </Suspense>
  );
}

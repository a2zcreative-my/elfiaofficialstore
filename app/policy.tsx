"use client";

/** v1.49.3 — the frame the four policy pages share, and the facts in them
    that the Worker owns. A fee or a deadline typed into a policy goes stale
    (the old page promised 48 hours when the shop held stock for 12), so those
    are read live, and the words still make sense if the read fails. */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

import { fmtRM, type StoreConfig } from "@/lib/config";

let once: Promise<StoreConfig | null> | null = null;
/** undefined while it is on its way, null if it could not be read. */
export function useShop(): StoreConfig | null | undefined {
  const [shop, setShop] = useState<StoreConfig | null | undefined>(undefined);
  useEffect(() => {
    once ??= fetch("/api/v1/store-config").then((r) => (r.ok ? (r.json() as Promise<StoreConfig>) : null)).catch(() => null);
    void once.then(setShop);
  }, []);
  return shop;
}

/** ui.tsx's Skel is a <div>, which may not sit inside a paragraph. This is the
    same pulse as a <span>, for a figure in the middle of a sentence. */
export const Wait = ({ width }: { width: string }) =>
  <span className={`inline-block h-3.5 animate-pulse rounded bg-elfia-blush/70 align-middle ${width}`} aria-hidden />;

const PAGES = [
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
  { href: "/refund", label: "Refund & cancellation" },
  { href: "/shipping", label: "Shipping" },
] as const;

export function Policy({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <main className="px-6 py-12">
      <article className="mx-auto w-full max-w-2xl space-y-8 text-sm leading-relaxed text-stone-700">
        <header>
          <h1 className="text-2xl font-bold text-elfia-deep">{title}</h1>
          <p className="mt-1 text-xs text-elfia-muted">Last updated {updated}</p>
        </header>
        {children}
        <Section title="Contact us">
          <Contact /> The business that runs this shop, its registration number and its address are on our <Link href="/contact" className="font-semibold text-elfia-deep underline underline-offset-2">contact page</Link>.
        </Section>
        <nav aria-label="Policies" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-stone-200 pt-5 text-[13px]">
          {PAGES.map((p) => <Link key={p.href} href={p.href} className="font-medium text-elfia-deep underline underline-offset-2">{p.label}</Link>)}
        </nav>
      </article>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-lg font-bold text-elfia-deep">{title}</h2>
      <div className="mt-2 space-y-2">{children}</div>
    </section>
  );
}

export function Contact() {
  const shop = useShop();
  if (shop === undefined) return <>WhatsApp us: <Wait width="w-28" /></>;
  const digits = shop?.whatsapp_digits ?? "";
  if (digits.length < 9 || digits === "60000000000") return <>WhatsApp us using the button on this page.</>;
  return <>WhatsApp us at <a className="font-semibold text-elfia-deep underline underline-offset-2" rel="noopener" href={`https://wa.me/${digits}`}>+{digits}</a>.</>;
}

export function DeliveryFee() {
  const shop = useShop();
  return (
    <p>
      The delivery fee is shown in your cart and at checkout, before you place the order.
      {shop === undefined && <> <Wait width="w-48" /></>}
      {shop && <> It is currently {fmtRM(shop.shipping_cents)} per order, and free for orders of {fmtRM(shop.free_above_cents)} or more.</>}
    </p>
  );
}

export function HoldTime() {
  const shop = useShop();
  const hours = shop?.hold_hours;
  return <>the time shown on your order page{shop === undefined ? <> <Wait width="w-24" /></> : hours ? <> (currently {hours} hours)</> : null}</>;
}

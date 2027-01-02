/** The old address of every policy. v1.49.3 split it into four pages, because
    a payment provider wants a separate address for each. This one stays, as
    links to it (and to /policies#privacy) are already out in the world. */
import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";
import Link from "next/link";

import { T } from "./../lang";

export const metadata: Metadata = { title: TITLES["/policies"].ms };

const PAGES = [
  { id: "shipping", href: "/shipping", title: { ms: "Polisi penghantaran", en: "Shipping policy" }, note: { ms: "Kawasan penghantaran, tempoh dan kosnya.", en: "Where we deliver, how long it takes and what it costs." } },
  { id: "refund", href: "/refund", title: { ms: "Polisi bayaran balik & pembatalan", en: "Refund & cancellation policy" }, note: { ms: "Membatalkan pesanan, memulangkan barang dan mendapatkan wang anda semula.", en: "Cancelling, returning an item and getting your money back." } },
  { id: "terms", href: "/terms", title: { ms: "Terma & syarat", en: "Terms & conditions" }, note: { ms: "Cara pesanan dan pembayaran berfungsi.", en: "How ordering and payment work." } },
  { id: "privacy", href: "/privacy", title: { ms: "Polisi privasi", en: "Privacy policy" }, note: { ms: "Apa yang kami kumpul, sebabnya, dan hak anda. Dalam Bahasa Malaysia dan Inggeris.", en: "What we collect, why, and your rights. In English and Bahasa Malaysia." } },
];

export default function Policies() {
  return (
    <main className="px-6 py-12">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold text-elfia-deep"><T ms="Polisi" en="Policies" /></h1>
        <div className="mt-5 space-y-3">
          {PAGES.map((p) => (
            <Link key={p.id} id={p.id} href={p.href} className="block rounded-2xl border border-elfia-line bg-white p-5 hover:border-elfia-rose">
              <span className="block text-sm font-semibold text-elfia-deep"><T {...p.title} /></span>
              <span className="mt-1 block text-xs text-elfia-body"><T {...p.note} /></span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

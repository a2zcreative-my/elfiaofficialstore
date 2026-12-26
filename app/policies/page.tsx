/** The old address of every policy. v1.49.3 split it into four pages, because
    a payment provider wants a separate address for each. This one stays, as
    links to it (and to /policies#privacy) are already out in the world. */
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Policies — ELFIA OFFICIAL STORE" };

const PAGES = [
  { id: "shipping", href: "/shipping", title: "Shipping policy", note: "Where we deliver, how long it takes and what it costs." },
  { id: "refund", href: "/refund", title: "Refund & cancellation policy", note: "Cancelling, returning an item and getting your money back." },
  { id: "terms", href: "/terms", title: "Terms & conditions", note: "How ordering and payment work." },
  { id: "privacy", href: "/privacy", title: "Privacy policy", note: "What we collect, why, and your rights. In English and Bahasa Malaysia." },
];

export default function Policies() {
  return (
    <main className="px-6 py-12">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-2xl font-bold text-elfia-deep">Policies</h1>
        <div className="mt-5 space-y-3">
          {PAGES.map((p) => (
            <Link key={p.id} id={p.id} href={p.href} className="block rounded-2xl border border-elfia-line bg-white p-5 hover:border-elfia-rose">
              <span className="block text-sm font-semibold text-elfia-deep">{p.title}</span>
              <span className="mt-1 block text-xs text-elfia-body">{p.note}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}

/** v1.62.0 — the owner: "Contact Us (Company Contact Details)". */
import type { Metadata } from "next";
import Link from "next/link";

import { CompanyDetails, WhatsAppCta } from "./../company";

export const metadata: Metadata = {
  title: "Contact us — ELFIA OFFICIAL STORE",
  description: "WhatsApp number, office address and company details for ELFIA OFFICIAL STORE.",
};

const link = "font-semibold text-elfia-deep underline underline-offset-4";

export default function Page() {
  return (
    <main className="px-5 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-elfia-ink">Contact us</h1>
        <p className="mt-2 text-sm leading-relaxed text-elfia-body">
          WhatsApp is the quickest way to reach us. If it is about an order, please include your order number.
        </p>
        <div className="mt-6"><WhatsAppCta /></div>

        <h2 className="mt-10 mb-3 text-xl font-bold text-elfia-ink">Company contact details</h2>
        <CompanyDetails />
        <p className="mt-4 text-sm leading-relaxed text-elfia-body">
          Please WhatsApp us before you visit or send anything back.
        </p>

        <h2 className="mt-10 text-xl font-bold text-elfia-ink">Quick answers</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-elfia-body">
          <li>Where is my order? <Link href="/track" className={link}>Track my order</Link></li>
          <li>When will it arrive, and what does delivery cost? <Link href="/shipping" className={link}>Shipping</Link></li>
          <li>Can I cancel or return it? <Link href="/refund" className={link}>Refunds</Link></li>
        </ul>
      </div>
    </main>
  );
}

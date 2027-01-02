/** v1.62.0 — the owner: "Contact Us (Company Contact Details)". */
import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";
import Link from "next/link";

import { T } from "./../lang";
import { CompanyDetails, WhatsAppCta } from "./../company";

export const metadata: Metadata = {
  title: TITLES["/contact"].ms,
  description: "Nombor WhatsApp, alamat pejabat dan butiran syarikat ELFIA OFFICIAL STORE.",
};

const link = "font-semibold text-elfia-deep underline underline-offset-4";

export default function Page() {
  return (
    <main className="px-5 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-elfia-ink"><T ms="Hubungi kami" en="Contact us" /></h1>
        <p className="mt-2 text-sm leading-relaxed text-elfia-body">
          <T ms="WhatsApp ialah cara paling cepat untuk menghubungi kami. Jika tentang pesanan, sila sertakan nombor pesanan anda."
            en="WhatsApp is the quickest way to reach us. If it is about an order, please include your order number." />
        </p>
        <div className="mt-6"><WhatsAppCta /></div>

        <h2 className="mt-10 mb-3 text-xl font-bold text-elfia-ink"><T ms="Butiran hubungan syarikat" en="Company contact details" /></h2>
        <CompanyDetails />
        <p className="mt-4 text-sm leading-relaxed text-elfia-body">
          <T ms="Sila WhatsApp kami sebelum datang atau memulangkan apa-apa." en="Please WhatsApp us before you visit or send anything back." />
        </p>

        <h2 className="mt-10 text-xl font-bold text-elfia-ink"><T ms="Jawapan pantas" en="Quick answers" /></h2>
        <ul className="mt-3 space-y-2.5 text-sm text-elfia-body">
          <li><T ms="Di mana pesanan saya?" en="Where is my order?" /> <Link href="/track" className={link}><T ms="Jejak pesanan" en="Track my order" /></Link></li>
          <li><T ms="Bila ia sampai, dan berapa kos penghantaran?" en="When will it arrive, and what does delivery cost?" /> <Link href="/shipping" className={link}><T ms="Penghantaran" en="Shipping" /></Link></li>
          <li><T ms="Boleh saya batalkan atau pulangkan?" en="Can I cancel or return it?" /> <Link href="/refund" className={link}><T ms="Bayaran balik" en="Refunds" /></Link></li>
        </ul>
      </div>
    </main>
  );
}

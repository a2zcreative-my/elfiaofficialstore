/** v1.62.0 — the owner: "About Us (Company Information)". Only what the shop
    can stand behind: no founding story, awards or numbers nobody supplied. */
import type { Metadata } from "next";
import Link from "next/link";

import { STORE, btnClass } from "@/lib/config";
import { TITLES } from "@/lib/titles";

import { T } from "./../lang";
import { CompanyDetails } from "./../company";

export const metadata: Metadata = {
  title: TITLES["/about"].ms,
  description: "Tentang ELFIA: tudung bawal dan shawl chiffon, dijual terus dan dihantar ke seluruh Malaysia, serta syarikat di sebalik kedai ini.",
};

const POINTS = [
  { title: { ms: "Terus daripada ELFIA", en: "Direct from ELFIA" }, text: { ms: "Ini kedai rasmi ELFIA. Anda pesan daripada kami, dan kami bungkus serta hantar kepada anda.", en: "This is ELFIA's official store. You order from us, and we pack and send it to you." } },
  { title: { ms: "Bayaran selamat", en: "Secure payment" }, text: { ms: "Bayaran diuruskan oleh Bayarcash, penyedia pembayaran kami. Kami tidak pernah melihat kata laluan bank anda.", en: "Payments are handled by Bayarcash, our payment provider. We never see your bank password." } },
  { title: { ms: "Setiap pesanan boleh dijejaki", en: "You can follow every order" }, text: { ms: "Lihat bila ia dibayar, dibungkus dan dihantar, dengan nombor penjejakan kurier.", en: "See when it is paid, packed and shipped, with the courier's tracking number." } },
];

export default function Page() {
  return (
    <main className="px-5 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-elfia-ink"><T ms="Tentang kami" en="About us" /></h1>
        <p className="display mt-3 text-xl text-elfia-deep"><T {...STORE.tagline} /></p>
        <p className="mt-3 text-sm leading-relaxed text-elfia-body">
          <T ms="ELFIA menjual tudung bawal dan shawl chiffon dalam talian, terus kepada pelanggan di seluruh Malaysia. Setiap warna ditunjukkan dengan harganya dan sama ada ia ada stok hari ini."
            en="ELFIA sells bawal and chiffon shawls online, direct to customers across Malaysia. Every shade is shown with its price and whether it is in stock today." />
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {POINTS.map((p) => (
            <div key={p.title.en}>
              <p className="text-sm font-semibold text-elfia-ink"><T {...p.title} /></p>
              <p className="mt-1 text-sm leading-relaxed text-elfia-body"><T {...p.text} /></p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 mb-3 text-xl font-bold text-elfia-ink"><T ms="Maklumat syarikat" en="Company information" /></h2>
        <CompanyDetails />

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link href="/shop" className={`${btnClass} w-full sm:w-auto`}><T ms="Lihat semua warna" en="Shop all shades" /></Link>
          <Link href="/contact" className="py-1 text-center text-sm font-semibold text-elfia-deep underline underline-offset-4"><T ms="Hubungi kami" en="Contact us" /></Link>
        </div>
      </div>
    </main>
  );
}

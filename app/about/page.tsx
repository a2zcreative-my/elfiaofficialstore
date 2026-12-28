/** v1.62.0 — the owner: "About Us (Company Information)". Only what the shop
    can stand behind: no founding story, awards or numbers nobody supplied. */
import type { Metadata } from "next";
import Link from "next/link";

import { STORE, btnClass } from "@/lib/config";

import { CompanyDetails } from "./../company";

export const metadata: Metadata = {
  title: "About us — ELFIA OFFICIAL STORE",
  description: "About ELFIA: bawal and chiffon shawls, sold direct and delivered across Malaysia, and the company behind the shop.",
};

const POINTS = [
  { title: "Direct from ELFIA", text: "This is ELFIA's official store. You order from us, and we pack and send it to you." },
  { title: "Secure payment", text: "Payments are handled by Bayarcash, our payment provider. We never see your bank password." },
  { title: "You can follow every order", text: "See when it is paid, packed and shipped, with the courier's tracking number." },
];

export default function Page() {
  return (
    <main className="px-5 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="text-3xl font-bold text-elfia-ink">About us</h1>
        <p className="display mt-3 text-xl text-elfia-deep">{STORE.tagline}</p>
        <p className="mt-3 text-sm leading-relaxed text-elfia-body">
          ELFIA sells bawal and chiffon shawls online, direct to customers across Malaysia.
          Every shade is shown with its price and whether it is in stock today.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {POINTS.map((p) => (
            <div key={p.title}>
              <p className="text-sm font-semibold text-elfia-ink">{p.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-elfia-body">{p.text}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-10 mb-3 text-xl font-bold text-elfia-ink">Company information</h2>
        <CompanyDetails />

        <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <Link href="/shop" className={`${btnClass} w-full sm:w-auto`}>Shop all shades</Link>
          <Link href="/contact" className="py-1 text-center text-sm font-semibold text-elfia-deep underline underline-offset-4">Contact us</Link>
        </div>
      </div>
    </main>
  );
}

"use client";

/** v1.62.0 — who is behind the shop, for /about and /contact.
 *
 * The business name and SSM number are read out of the footer's OPERATOR_LINE,
 * the one line in this repo allowed to hold them (tests/brand-isolation.mjs).
 * The WhatsApp number is the Worker's, as everywhere else. */
import { btnClass, waLink } from "@/lib/config";

import { OPERATOR_LINE } from "./chrome";
import { useLang } from "./lang";
import { Wait, useShop } from "./policy";

const [business = "", registration = ""] = OPERATOR_LINE.replace(/^.*operated by /, "").split(" \u00b7 ");

/** The registered office, as the company publishes it. */
const ADDRESS = ["34-02, Jalan Setia Tropika 1/1", "Taman Setia Tropika", "81200 Johor Bahru, Johor", "Malaysia"];
const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ADDRESS.join(", "))}`;

/** 60123456789 → +60 12-345 6789, the way a Malaysian number is written. */
const pretty = (d: string): string => d.replace(/^60(\d{2})(\d{3,4})(\d{4})$/, "+60 $1-$2 $3").replace(/^(?=\d)/, "+");

function useWhatsApp(): string | null | undefined {
  const shop = useShop();
  if (shop === undefined) return undefined;
  const d = (shop?.whatsapp_digits ?? "").replace(/\D/g, "");
  return d.length < 9 || d === "60000000000" ? null : d;
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-3.5 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className="text-xs font-medium text-elfia-muted sm:pt-0.5">{label}</dt>
      <dd className="mt-1 text-sm leading-relaxed text-elfia-ink sm:mt-0">{children}</dd>
    </div>
  );
}

export function CompanyDetails() {
  const { t } = useLang();
  const digits = useWhatsApp();
  const link = "font-semibold text-elfia-deep underline underline-offset-4";
  return (
    <dl className="divide-y divide-elfia-line border-y border-elfia-line">
      <Row label={t("Nama perniagaan", "Business name")}>{business}</Row>
      <Row label={t("Nombor pendaftaran", "Registration number")}>{registration}</Row>
      <Row label={t("Jenama", "Brand")}>ELFIA</Row>
      <Row label="WhatsApp">
        {digits === undefined ? <Wait width="w-36" />
          : digits ? <a className={link} rel="noopener noreferrer" target="_blank" href={waLink(digits, t("Hai ELFIA! ", "Hi ELFIA! "))}>{pretty(digits)}</a>
          : t("Guna butang WhatsApp di halaman ini", "Use the WhatsApp button on this page")}
      </Row>
      <Row label={t("Alamat pejabat", "Office address")}>
        <address className="not-italic">{ADDRESS.map((l) => <span key={l} className="block">{l}</span>)}</address>
        <a className={`mt-1.5 inline-block ${link}`} rel="noopener noreferrer" target="_blank" href={MAP}>{t("Buka di Google Maps", "Open in Google Maps")}</a>
      </Row>
    </dl>
  );
}

export function WhatsAppCta() {
  const { t } = useLang();
  const digits = useWhatsApp();
  if (digits === undefined) return <span className="block h-12 w-full animate-pulse bg-elfia-blush/70 sm:w-64" aria-hidden />;
  if (!digits) return null;
  return (
    <a className={`${btnClass} w-full sm:w-64`} rel="noopener noreferrer" target="_blank" href={waLink(digits, t("Hai ELFIA! Saya ada soalan.", "Hi ELFIA! I have a question."))}>
      {t("WhatsApp kami", "WhatsApp us")}
    </a>
  );
}

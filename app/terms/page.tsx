/** v1.49.3 — the terms a payment provider asks for. They describe what the
    shop already does. */
import type { Metadata } from "next";

import { HoldTime, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: "Terms & conditions — ELFIA OFFICIAL STORE",
  description: "The terms for ordering from ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title="Terms & conditions" updated="26 December 2026">
      <Section title="About these terms">
        <p>These terms apply when you browse or order from ELFIA OFFICIAL STORE. By placing an order you agree to them.</p>
      </Section>
      <Section title="Products and prices">
        <p>Prices are in Malaysian ringgit (RM). The total, including delivery, is shown before you place an order.</p>
        <p>We photograph our products carefully, but colours can look slightly different from one screen to another.</p>
      </Section>
      <Section title="Orders and payment">
        <p>You can pay by online banking (FPX), DuitNow QR or Boost PayFlex through our payment provider, Bayarcash, when they are offered on your order page. Boost PayFlex is a pay-later service from Boost, under its own terms. We never see or store your banking login.</p>
        <p>Placing an order reserves the items for you. If we do not receive payment within <HoldTime />, the order may be cancelled and the items released.</p>
        <p>Online payments are confirmed automatically. If online payment is not available, your order page shows our bank account instead: upload your receipt there and we confirm it by hand, usually within a few hours.</p>
        <p>If we cannot supply something you have paid for, we will tell you, and you can choose a replacement item, wait for new stock, or have a full refund for it.</p>
      </Section>
      <Section title="Your details">
        <p>Please give a correct name, phone number and delivery address, so your order can reach you. Your order link opens your order, so share it only with people you trust.</p>
      </Section>
      <Section title="Our content">
        <p>The ELFIA name, logo, photos and text on this site belong to us or are used with permission. Please ask before using them.</p>
      </Section>
      <Section title="Law">
        <p>These terms follow the laws of Malaysia. Nothing in them takes away your rights under the Consumer Protection Act 1999.</p>
      </Section>
    </Policy>
  );
}

/** v1.49.3 — returns and refunds, moved from /policies with the same terms. */
import type { Metadata } from "next";

import { HoldTime, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: "Refund & cancellation policy — ELFIA OFFICIAL STORE",
  description: "How to cancel an order, return an item and get a refund from ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title="Refund & cancellation policy" updated="27 December 2026">
      <Section title="Cancelling an order">
        <p>If you have not paid, you can cancel the order yourself on your order page. If you do nothing, it may be cancelled after <HoldTime />, and you are not charged.</p>
        <p>If you have paid, WhatsApp us within 24 hours of paying. If the order has not been shipped, we will cancel it and refund you in full.</p>
        <p>After 24 hours, please still ask. We will tell you whether the order can be cancelled, but we cannot promise it. Once an order has shipped, the return terms below apply.</p>
      </Section>
      <Section title="Wrong or damaged items">
        <p>WhatsApp us a photo within 3 days of delivery. We will replace the item or refund it in full, and we pay the return postage.</p>
      </Section>
      <Section title="Change of mind">
        <p>Contact us within 7 days of delivery. Items must be unworn, unwashed and in their original packaging. You pay the return postage.</p>
      </Section>
      <Section title="How refunds are paid">
        <p>Refunds are paid by bank transfer. For a cancelled order, we pay within 3 working days of confirming the cancellation. For a return, we pay within 7 working days of receiving the item.</p>
      </Section>
    </Policy>
  );
}

/** v1.49.3 — returns and refunds, moved from /policies with the same terms. */
import type { Metadata } from "next";

import { HoldTime, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: "Refund & cancellation policy — ELFIA OFFICIAL STORE",
  description: "How to cancel an order, return an item and get a refund from ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title="Refund & cancellation policy" updated="26 December 2026">
      <Section title="Cancelling an order">
        <p>If you have not paid, you do not need to do anything. The order may be cancelled after <HoldTime />, and you are not charged.</p>
        <p>If you have paid and want to cancel, WhatsApp us as soon as you can. If the order has not been shipped, we will cancel it and refund you in full. Once it has shipped, the return terms below apply.</p>
      </Section>
      <Section title="Wrong or damaged items">
        <p>WhatsApp us a photo within 3 days of delivery. We will replace the item or refund it in full, and we pay the return postage.</p>
      </Section>
      <Section title="Change of mind">
        <p>Contact us within 7 days of delivery. Items must be unworn, unwashed and in their original packaging. You pay the return postage.</p>
      </Section>
      <Section title="How refunds are paid">
        <p>Refunds are paid by bank transfer within 7 working days of us receiving the return, or of us agreeing to cancel an order that has not shipped.</p>
      </Section>
    </Policy>
  );
}

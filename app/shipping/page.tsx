/** v1.49.3 — delivery, moved from /policies with the same terms. */
import type { Metadata } from "next";

import { DeliveryFee, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: "Shipping policy — ELFIA OFFICIAL STORE",
  description: "Delivery areas, times and fees for ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title="Shipping policy" updated="26 December 2026">
      <Section title="Where we deliver">
        <p>We deliver by courier across Malaysia.</p>
      </Section>
      <Section title="How long it takes">
        <p>Orders are packed within 1–2 working days after payment is confirmed. Delivery typically takes 2–5 working days. East Malaysia may take longer.</p>
      </Section>
      <Section title="Delivery fee">
        <DeliveryFee />
      </Section>
      <Section title="Tracking your order">
        <p>Your tracking number appears on your order page as soon as we ship. If your parcel is late or has not arrived, WhatsApp us with your order number and we will check with the courier.</p>
      </Section>
    </Policy>
  );
}

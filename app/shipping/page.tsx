/** v1.49.3 — delivery, moved from /policies with the same terms. */
import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";

import { T } from "./../lang";
import { DeliveryFee, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: TITLES["/shipping"].ms,
  description: "Kawasan, tempoh dan kos penghantaran ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title={{ ms: "Polisi penghantaran", en: "Shipping policy" }} updated={{ ms: "2 Januari 2027", en: "2 January 2027" }}>
      <Section title={{ ms: "Kawasan penghantaran", en: "Where we deliver" }}>
        <p><T ms={<>Kami hantar dengan kurier ke seluruh Malaysia: Semenanjung, Sabah, Sarawak dan Labuan.</>} en={<>We deliver by courier across Malaysia: the Peninsula, Sabah, Sarawak and Labuan.</>} /></p>
      </Section>
      <Section title={{ ms: "Berapa lama", en: "How long it takes" }}>
        <p><T ms={<>Pesanan dibungkus dalam 1–2 hari bekerja selepas bayaran disahkan. Penghantaran biasanya mengambil masa 2–5 hari bekerja. Sabah dan Sarawak mungkin lebih lama.</>} en={<>Orders are packed within 1–2 working days after payment is confirmed. Delivery typically takes 2–5 working days. East Malaysia may take longer.</>} /></p>
      </Section>
      <Section title={{ ms: "Kos penghantaran", en: "Delivery fee" }}>
        <DeliveryFee />
      </Section>
      <Section title={{ ms: "Jejak pesanan anda", en: "Tracking your order" }}>
        <p><T ms={<>Nombor penjejakan muncul pada halaman pesanan anda sebaik sahaja kami menghantarnya. Jika bungkusan lewat atau belum sampai, WhatsApp kami dengan nombor pesanan anda dan kami akan semak dengan kurier.</>} en={<>Your tracking number appears on your order page as soon as we ship. If your parcel is late or has not arrived, WhatsApp us with your order number and we will check with the courier.</>} /></p>
      </Section>
    </Policy>
  );
}

/** v1.49.3 — returns and refunds, moved from /policies with the same terms. */
import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";

import { T } from "./../lang";
import { HoldTime, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: TITLES["/refund"].ms,
  description: "Cara membatalkan pesanan, memulangkan barang dan mendapat bayaran balik daripada ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title={{ ms: "Polisi bayaran balik & pembatalan", en: "Refund & cancellation policy" }} updated={{ ms: "27 Disember 2026", en: "27 December 2026" }}>
      <Section title={{ ms: "Membatalkan pesanan", en: "Cancelling an order" }}>
        <p><T ms={<>Jika anda belum membayar, anda boleh membatalkan pesanan sendiri pada halaman pesanan anda. Jika anda tidak berbuat apa-apa, pesanan mungkin dibatalkan selepas <HoldTime />, dan anda tidak dikenakan bayaran.</>} en={<>If you have not paid, you can cancel the order yourself on your order page. If you do nothing, it may be cancelled after <HoldTime />, and you are not charged.</>} /></p>
        <p><T ms={<>Jika anda sudah membayar, WhatsApp kami dalam masa 24 jam selepas bayaran. Jika pesanan belum dihantar, kami akan membatalkannya dan memulangkan wang anda sepenuhnya.</>} en={<>If you have paid, WhatsApp us within 24 hours of paying. If the order has not been shipped, we will cancel it and refund you in full.</>} /></p>
        <p><T ms={<>Selepas 24 jam, sila tetap bertanya. Kami akan beritahu sama ada pesanan boleh dibatalkan, tetapi kami tidak dapat menjanjikannya. Selepas pesanan dihantar, syarat pemulangan di bawah terpakai.</>} en={<>After 24 hours, please still ask. We will tell you whether the order can be cancelled, but we cannot promise it. Once an order has shipped, the return terms below apply.</>} /></p>
      </Section>
      <Section title={{ ms: "Barang salah atau rosak", en: "Wrong or damaged items" }}>
        <p><T ms={<>WhatsApp kami gambarnya dalam masa 3 hari selepas diterima. Kami akan menggantikan barang atau memulangkan wang sepenuhnya, dan kami menanggung kos pos pemulangan.</>} en={<>WhatsApp us a photo within 3 days of delivery. We will replace the item or refund it in full, and we pay the return postage.</>} /></p>
      </Section>
      <Section title={{ ms: "Bertukar fikiran", en: "Change of mind" }}>
        <p><T ms={<>Hubungi kami dalam masa 7 hari selepas diterima. Barang mestilah belum dipakai, belum dibasuh dan dalam pembungkusan asal. Anda menanggung kos pos pemulangan.</>} en={<>Contact us within 7 days of delivery. Items must be unworn, unwashed and in their original packaging. You pay the return postage.</>} /></p>
      </Section>
      <Section title={{ ms: "Cara bayaran balik dibuat", en: "How refunds are paid" }}>
        <p><T ms={<>Bayaran balik dibuat melalui pindahan bank. Untuk pesanan yang dibatalkan, kami bayar dalam masa 3 hari bekerja selepas pembatalan disahkan. Untuk pemulangan, kami bayar dalam masa 7 hari bekerja selepas menerima barang.</>} en={<>Refunds are paid by bank transfer. For a cancelled order, we pay within 3 working days of confirming the cancellation. For a return, we pay within 7 working days of receiving the item.</>} /></p>
      </Section>
    </Policy>
  );
}

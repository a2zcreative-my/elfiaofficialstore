/** v1.49.3 — the terms a payment provider asks for. They describe what the
    shop already does. */
import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";

import { T } from "./../lang";
import { HoldTime, Policy, Section } from "./../policy";

export const metadata: Metadata = {
  title: TITLES["/terms"].ms,
  description: "Terma untuk membuat pesanan daripada ELFIA OFFICIAL STORE.",
};

export default function Page() {
  return (
    <Policy title={{ ms: "Terma & syarat", en: "Terms & conditions" }} updated={{ ms: "26 Disember 2026", en: "26 December 2026" }}>
      <Section title={{ ms: "Tentang terma ini", en: "About these terms" }}>
        <p><T ms={<>Terma ini terpakai apabila anda melayari atau membuat pesanan daripada ELFIA OFFICIAL STORE. Dengan membuat pesanan, anda bersetuju dengannya.</>} en={<>These terms apply when you browse or order from ELFIA OFFICIAL STORE. By placing an order you agree to them.</>} /></p>
      </Section>
      <Section title={{ ms: "Produk dan harga", en: "Products and prices" }}>
        <p><T ms={<>Harga adalah dalam ringgit Malaysia (RM). Jumlah, termasuk penghantaran, ditunjukkan sebelum anda membuat pesanan.</>} en={<>Prices are in Malaysian ringgit (RM). The total, including delivery, is shown before you place an order.</>} /></p>
        <p><T ms={<>Kami mengambil gambar produk dengan teliti, tetapi warna mungkin kelihatan sedikit berbeza antara satu skrin dengan skrin yang lain.</>} en={<>We photograph our products carefully, but colours can look slightly different from one screen to another.</>} /></p>
      </Section>
      <Section title={{ ms: "Pesanan dan pembayaran", en: "Orders and payment" }}>
        <p><T ms={<>Anda boleh membayar dengan perbankan dalam talian (FPX), DuitNow QR atau Boost PayFlex melalui penyedia pembayaran kami, Bayarcash, apabila ia ditawarkan pada halaman pesanan anda. Boost PayFlex ialah perkhidmatan bayar kemudian daripada Boost, di bawah termanya sendiri. Kami tidak pernah melihat atau menyimpan log masuk perbankan anda.</>} en={<>You can pay by online banking (FPX), DuitNow QR or Boost PayFlex through our payment provider, Bayarcash, when they are offered on your order page. Boost PayFlex is a pay-later service from Boost, under its own terms. We never see or store your banking login.</>} /></p>
        <p><T ms={<>Apabila anda membuat pesanan, barang disimpan untuk anda. Jika kami tidak menerima bayaran dalam <HoldTime />, pesanan mungkin dibatalkan dan barang dilepaskan.</>} en={<>Placing an order reserves the items for you. If we do not receive payment within <HoldTime />, the order may be cancelled and the items released.</>} /></p>
        <p><T ms={<>Bayaran dalam talian disahkan secara automatik. Jika bayaran dalam talian tidak tersedia, halaman pesanan anda menunjukkan akaun bank kami: muat naik resit anda di situ dan kami sahkan sendiri, biasanya dalam beberapa jam.</>} en={<>Online payments are confirmed automatically. If online payment is not available, your order page shows our bank account instead: upload your receipt there and we confirm it by hand, usually within a few hours.</>} /></p>
        <p><T ms={<>Jika kami tidak dapat membekalkan barang yang telah anda bayar, kami akan beritahu anda, dan anda boleh memilih barang ganti, menunggu stok baharu, atau mendapat bayaran balik penuh untuknya.</>} en={<>If we cannot supply something you have paid for, we will tell you, and you can choose a replacement item, wait for new stock, or have a full refund for it.</>} /></p>
      </Section>
      <Section title={{ ms: "Butiran anda", en: "Your details" }}>
        <p><T ms={<>Sila beri nama, nombor telefon dan alamat penghantaran yang betul supaya pesanan sampai kepada anda. Pautan pesanan anda membuka pesanan anda, jadi kongsikannya hanya dengan orang yang anda percayai.</>} en={<>Please give a correct name, phone number and delivery address, so your order can reach you. Your order link opens your order, so share it only with people you trust.</>} /></p>
      </Section>
      <Section title={{ ms: "Kandungan kami", en: "Our content" }}>
        <p><T ms={<>Nama ELFIA, logo, gambar dan teks di laman ini milik kami atau digunakan dengan kebenaran. Sila minta izin sebelum menggunakannya.</>} en={<>The ELFIA name, logo, photos and text on this site belong to us or are used with permission. Please ask before using them.</>} /></p>
      </Section>
      <Section title={{ ms: "Undang-undang", en: "Law" }}>
        <p><T ms={<>Terma ini tertakluk kepada undang-undang Malaysia. Tiada apa-apa di dalamnya yang mengurangkan hak anda di bawah Akta Perlindungan Pengguna 1999.</>} en={<>These terms follow the laws of Malaysia. Nothing in them takes away your rights under the Consumer Protection Act 1999.</>} /></p>
      </Section>
    </Policy>
  );
}

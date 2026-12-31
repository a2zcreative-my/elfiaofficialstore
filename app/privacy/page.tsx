/** The PDPA privacy notice (v1.3.0), given its own address in v1.49.3.
    The Personal Data Protection Act 2010 (s.7) requires it in BOTH English
    and Bahasa Malaysia. It says what the system ACTUALLY does: nothing is
    promised that the code does not enforce, and nothing collected is left
    unsaid. */
import type { Metadata } from "next";

import { Policy } from "./../policy";

export const metadata: Metadata = {
  title: "Privacy policy — ELFIA OFFICIAL STORE",
  description: "What ELFIA OFFICIAL STORE collects, why, who sees it, and your rights.",
};

export default function Page() {
  return (
    <Policy title="Privacy policy" updated="31 December 2026">
      <section>
        <h2 className="text-lg font-bold text-elfia-deep">Privacy notice (PDPA 2010)</h2>
        <p className="mt-2">
          <strong>What we collect.</strong> When you order: your name, phone
          number, delivery address, and email if you give one — plus your
          payment receipt if you upload it. If you give an email, we also
          make you an account with these details, and email you a link to set
          a password. If you create an account yourself: the same details.
          Your password is stored only as a secure hash — we cannot read it.
        </p>
        <p className="mt-2">
          <strong>Why.</strong> To deliver your order, confirm payment, email you
          about that order if you gave an email,
          answer your messages, and keep the business records the law
          requires. We send you promotions <em>only</em> if you tick the
          consent box — it is optional, never pre-ticked, and you can
          withdraw anytime from your account page or by WhatsApp; it takes
          effect immediately.
        </p>
        <p className="mt-2">
          <strong>Website statistics.</strong> Our site counts visits
          anonymously — approximate location (state/city) and pages viewed
          only. No cookies are set for this, no IP address is stored, and
          nothing links a visit to a person; raw counts are deleted after
          60 days.
        </p>
        <p className="mt-2">
          <strong>Who sees it.</strong> Couriers (to deliver), our payment
          provider (to process online payment), our email service (to send
          order updates), and the order-management
          system we use to run the shop. Your data is never sold and never
          used by anyone else for their own marketing.
        </p>
        <p className="mt-2">
          <strong>Your rights.</strong> You may ask to see the personal data
          we hold about you, correct it, or withdraw marketing consent —
          WhatsApp us and we will act on it. Order records are kept as long
          as bookkeeping and tax law require, then no longer.
        </p>
      </section>
      <section lang="ms">
        <h2 className="text-lg font-bold text-elfia-deep">Notis privasi (APDP 2010)</h2>
        <p className="mt-2">
          <strong>Apa yang kami kumpul.</strong> Semasa anda membuat
          pesanan: nama, nombor telefon, alamat penghantaran, dan emel jika
          diberikan — serta resit pembayaran jika anda muat naik. Jika anda
          memberikan emel, kami juga membuka akaun untuk anda dengan butiran
          ini dan menghantar pautan untuk menetapkan kata laluan. Jika anda
          membuka akaun sendiri: butiran yang sama. Kata laluan disimpan
          sebagai cincangan selamat sahaja — kami tidak dapat membacanya.
        </p>
        <p className="mt-2">
          <strong>Tujuan.</strong> Untuk menghantar pesanan anda, mengesahkan
          pembayaran, menghantar emel tentang pesanan itu jika anda memberikan
          emel, menjawab mesej anda, dan menyimpan rekod perniagaan
          yang dikehendaki undang-undang. Promosi dihantar <em>hanya</em>{" "}
          jika anda menanda kotak persetujuan — ia pilihan, tidak pernah
          ditanda awal, dan boleh ditarik balik bila-bila masa melalui
          halaman akaun atau WhatsApp; berkuat kuasa serta-merta.
        </p>
        <p className="mt-2">
          <strong>Statistik laman.</strong> Laman kami mengira lawatan tanpa
          nama — lokasi anggaran (negeri/bandar) dan halaman yang dilihat
          sahaja. Tiada kuki ditetapkan untuk ini, tiada alamat IP disimpan,
          dan tiada apa-apa yang mengaitkan lawatan dengan seseorang; data
          mentah dipadam selepas 60 hari.
        </p>
        <p className="mt-2">
          <strong>Siapa yang melihatnya.</strong> Kurier (untuk penghantaran),
          penyedia pembayaran kami (untuk pembayaran dalam talian),
          perkhidmatan emel kami (untuk menghantar kemas kini pesanan), dan
          sistem pengurusan pesanan yang kami gunakan untuk mengendalikan
          kedai. Data anda tidak pernah dijual dan tidak digunakan oleh
          pihak lain untuk pemasaran mereka sendiri.
        </p>
        <p className="mt-2">
          <strong>Hak anda.</strong> Anda boleh meminta untuk melihat data
          peribadi anda, membetulkannya, atau menarik balik persetujuan
          pemasaran — hubungi kami di WhatsApp dan kami akan melaksanakannya.
          Rekod pesanan disimpan selama tempoh yang dikehendaki oleh
          undang-undang simpan kira dan cukai sahaja.
        </p>
      </section>
    </Policy>
  );
}

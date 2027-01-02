import type { Bi } from "./lang";

/** v1.66.1 — the product descriptions in Bahasa Malaysia. The owner: "write
    the product descriptions in BM for me."

    The portal keeps one description per product, typed in English. This is
    keyed by that exact sentence, so the portal still has the last word: a
    description changed there no longer matches, and is shown as typed, in both
    languages, until its line here is changed too.

    LUMI CHAMPAGNE SAND and KHAKI have new English here as well. The portal
    describes their names, not the scarves in their photos, and the owner
    chose the photos. v1.67.0 — so do LUMI DUSTY OLIVE, LUMI MAHOGANY, ASH BLUE
    and SILVER, for the same reason, and LUMI AURORA, LUMI CELANDO and LUMI LUXE
    now say which colour they are: theirs never did. */
const ABOUT = new Map<string, string | Bi>([
  // LUMI SKY
  ["A soft sky-inspired blue that creates a fresh, light and calming appearance. Perfect for a clean, youthful and elegant style.",
    "Biru lembut yang diilhamkan daripada langit, segar, ringan dan menenangkan. Sesuai untuk gaya yang bersih, muda dan anggun."],
  // LUMI CHAMPAGNE SAND
  ["A refined blend of soft champagne and warm sand tones. Elegant, versatile and effortlessly luxurious for any occasion.",
    { ms: "Lavender lembut dengan jalur warna tembaga di tepinya dan sentuhan emas. Anggun, mudah dipadankan dan tampak mewah untuk apa jua majlis.",
      en: "A soft lavender with a copper line along its border and touches of gold. Elegant, versatile and effortlessly luxurious for any occasion." }],
  // LUMI DUSTY OLIVE
  ["A muted olive tone with a contemporary earthy feel. Easy to style and perfect for creating a calm, sophisticated and effortlessly modern look.",
    { ms: "Kelabu hangat dengan sentuhan zaitun yang redup dan jalur kuning halus. Mudah digayakan, sesuai untuk penampilan yang tenang, elegan dan bersahaja.",
      en: "A warm grey with a hint of muted olive and a fine yellow line. Easy to style and perfect for creating a calm, sophisticated and effortlessly modern look." }],
  // LUMI CELANDO
  ["A distinctive and elegant tone with a graceful character. Designed to bring a unique and sophisticated touch to your everyday styling.",
    { ms: "Hijau sage muda yang lembut dan anggun. Memberi sentuhan istimewa dan elegan pada gaya harian anda.",
      en: "A soft, pale sage green with a graceful character. Designed to bring a unique and sophisticated touch to your everyday styling." }],
  // LUMI LUXE
  ["An elegant and sophisticated shade created to embody effortless luxury. Perfect for those who appreciate a polished and premium aesthetic.",
    { ms: "Biru kelabu yang gelap dan anggun, dicipta untuk kemewahan yang bersahaja. Sesuai untuk anda yang gemar gaya kemas dan premium.",
      en: "A deep, elegant slate blue created to embody effortless luxury. Perfect for those who appreciate a polished and premium aesthetic." }],
  // LUMI AURORA
  ["Inspired by the enchanting glow of the aurora, this shade brings a dreamy and captivating touch to your wardrobe. Perfect for making a subtle statement.",
    { ms: "Lavender pucat yang berbaur dengan putih, diilhamkan daripada cahaya aurora yang memukau. Sesuai untuk tampil menonjol secara halus.",
      en: "A pale lavender melting into white, inspired by the enchanting glow of the aurora. Perfect for making a subtle statement." }],
  // LUMI MAHOGANY
  ["A deep, warm mahogany shade with a rich and sophisticated character. Ideal for creating a refined and luxurious look.",
    { ms: "Mauve redup yang hangat, lembut dan penuh karakter. Pilihan tepat untuk penampilan yang kemas dan mewah.",
      en: "A warm, dusty mauve with a soft and sophisticated character. Ideal for creating a refined and luxurious look." }],
  // LUMI BLUSH
  ["A soft blush tone that brings warmth and femininity to your style. Perfect for a delicate, fresh and elegant appearance.",
    "Pink blush yang lembut, memberi kehangatan dan sentuhan feminin pada gaya anda. Sesuai untuk penampilan yang halus, segar dan anggun."],
  // LUMI MIDNIGHT
  ["A deep and mysterious midnight tone with a luxurious presence. Designed for an effortlessly bold and sophisticated look.",
    "Warna tengah malam yang gelap dan penuh misteri, dengan aura yang mewah. Untuk penampilan yang berani dan elegan dengan mudah."],
  // LUMI LILAC
  ["A soft and dreamy lilac that adds a delicate touch of elegance. Perfect for creating a graceful, feminine and modern appearance.",
    "Lilac yang lembut dan menawan, dengan sentuhan anggun yang halus. Sesuai untuk gaya yang ayu, feminin dan moden."],
  // DARK BROWN
  ["A rich and earthy brown that brings warmth and sophistication to your style. A versatile shade for both casual and polished occasions.",
    "Coklat pekat yang hangat, memberi sentuhan elegan pada gaya anda. Warna serba boleh untuk gaya santai mahupun kemas."],
  // SOFT PINK
  ["A gentle and feminine pink that creates a fresh and graceful appearance. Perfect for a soft, elegant and effortlessly charming look.",
    "Pink yang lembut dan feminin, memberi penampilan yang segar dan ayu. Sesuai untuk gaya yang lembut, anggun dan menawan."],
  // ASH BLUE
  ["A calm and muted blue with a modern, understated elegance. Easy to style and perfect for a sophisticated everyday look.",
    { ms: "Biru terang yang jelas dan segar, dengan keanggunan moden yang bersahaja. Mudah digayakan, sesuai untuk penampilan harian yang elegan.",
      en: "A clear, bright blue with a modern, understated elegance. Easy to style and perfect for a sophisticated everyday look." }],
  // MAROON
  ["A deep, rich maroon that creates a warm and sophisticated appearance. Perfect for those who prefer timeless colours with a strong character.",
    "Merah maroon yang gelap dan pekat, memberi penampilan yang hangat dan elegan. Sesuai untuk anda yang suka warna malar segar dengan karakter yang kuat."],
  // EMERALD GREEN
  ["A rich and striking green inspired by the beauty of precious emeralds. A sophisticated choice for an elegant and confident look.",
    "Hijau yang pekat dan memukau, diilhamkan daripada keindahan batu zamrud. Pilihan elegan untuk penampilan yang anggun dan yakin."],
  // CHAMPAGNE
  ["A delicate champagne tone with an elegant and luxurious feel. Perfect for adding a subtle glow to your overall appearance.",
    "Warna champagne yang halus, anggun dan mewah. Sesuai untuk menambah seri yang lembut pada penampilan anda."],
  // LIME SOLERO
  ["A vibrant and refreshing shade that brings energy and personality to your look. Perfect for creating a fresh, youthful and confident style.",
    "Warna ceria dan menyegarkan yang memberi tenaga dan personaliti pada gaya anda. Sesuai untuk penampilan yang segar, muda dan yakin."],
  // DARK PURPLE
  ["A deep and captivating purple with a sophisticated character. Designed for those who love a bold yet elegant statement.",
    "Ungu gelap yang memikat dengan karakter yang elegan. Untuk anda yang suka gaya berani tetapi tetap anggun."],
  // MOCHA
  ["A rich, warm mocha shade that creates an effortlessly elegant and luxurious look. A versatile choice for everyday wear.",
    "Warna mocha yang pekat dan hangat, menjadikan gaya anda anggun dan mewah dengan mudah. Pilihan serba boleh untuk dipakai setiap hari."],
  // SILVER
  ["A sleek and graceful silver tone that adds a subtle contemporary touch. Perfect for creating a polished and sophisticated appearance.",
    { ms: "Perak kebiruan yang sangat lembut, hampir biru ais, dengan sentuhan moden yang halus. Sesuai untuk penampilan yang rapi dan elegan.",
      en: "A very soft, blue-tinted silver, close to ice blue, with a subtle contemporary touch. Perfect for creating a polished and sophisticated appearance." }],
  // KHAKI
  ["A warm, earthy neutral that brings a soft and sophisticated touch to your everyday style. Easy to pair with both light and dark tones.",
    { ms: "Putih lembut yang bersih dan bersahaja, memberi sentuhan elegan pada gaya harian anda. Mudah dipadankan dengan warna cerah mahupun gelap.",
      en: "A clean, soft white that brings an understated elegance to your everyday style. Easy to pair with both light and dark tones." }],
  // BLACK
  ["A classic and effortlessly elegant black that complements every outfit. Perfect for a refined, confident look that never goes out of style.",
    "Hitam klasik yang sentiasa anggun dan melengkapkan setiap pakaian. Sesuai untuk penampilan kemas dan yakin yang tidak lapuk dek zaman."],
]);

export const aboutOf = (description: string | null | undefined): Bi | null => {
  const en = description?.trim();
  if (!en) return null;
  const ours = ABOUT.get(en) ?? en;
  return typeof ours === "string" ? { ms: ours, en } : ours;
};

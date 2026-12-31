"use client";

/**
 * /catalog — her PDF, embedded, priced LIVE (v1.18.0).
 *
 * The CEO asked for a catalog slug (v1.15.0) and I built it out of the PDF's
 * page images. That was wrong in a way she caught immediately:
 *
 *   "I need the catalog fetch the prices from it actual price in web/mobile.
 *    this is to make everything automatically without me need to regenerate
 *    the pdf which is difficult for me"
 *
 * She is right. A price printed into a JPEG can never update — so the moment
 * she ran a promotion, the catalog would be quoting last month's numbers at
 * customers, and the only fix would be re-exporting a PDF and re-cutting five
 * images. That is not automation, it is homework.
 *
 * So the catalog is no longer a picture of a document. It is the SAME DATA
 * every other page uses — `/api/v1/products` — laid out to look like the
 * printed lookbook: the cream ground, the photo tiles (round until v1.53.1,
 * now the shop's own 3:4 cards), the shade name, the price. Every price here is the price the customer will be
 * charged, including a sale struck through, and it refreshes on the same
 * signal as the rest of the shop (useDataRefresh, v1.16.0).
 *
 * What this buys beyond correct prices: a new shade published in the portal
 * APPEARS IN THE CATALOG BY ITSELF. There is no step where anyone remembers
 * to update it, which is the only kind of "automatically" that survives a
 * busy week.
 *
 * v1.18.0 — and then she said, plainly: "I want my own PDF without create
 * any new catalog, I want PDF to be embedded with this website! I also want
 * to make sure this PDF able to fetch the actual prices of my Product!!!"
 *
 * Those three cannot all be true of a FILE, so the file is now BUILT ON
 * DEMAND: GET /api/v1/catalog.pdf draws a real PDF from the live database
 * every time anyone asks (worker/src/catalog-pdf.ts), using her cover
 * artwork for page one. It is embedded below.
 *
 * The embed is not the whole story, and pretending otherwise would ship a
 * blank rectangle to most of her customers: iOS Safari and Android Chrome do
 * not render a PDF inside a frame. So the frame is shown where the browser
 * can actually draw one, and the tiles below — the same products, the same
 * live prices — are what a phone gets, with the PDF one tap away. Nobody is
 * ever left looking at an empty box.
 *
 * v1.65.0 — the owner drew the shades as a colour palette: one row a shade,
 * the model's photo, three swatches of the cloth, its name and a word for its tone.
 * The rows below are that. The colour and the words come from the owner's
 * palette (lib/shade-card.ts); a shade added in the portal later has them read
 * from its photo until it is given a line there. The live price stays on every row:
 * it is the reason this page exists.
 */
import Link from "next/link";
import { useEffect, useState } from "react";

import {
  FEATURED_KEY, STORE, collectionsOf, comparePrice, fmtRM, isSoldOut, shadesOf, splitName,
  type Product,
} from "@/lib/config";
import { toneIn } from "@/lib/shade-card";

import { useLang } from "../lang";
import { Swatch, useCloth } from "../order-kit";
import { Icon, Skel, useDataRefresh } from "../ui";

/** The catalog's cover, from the stable route: the CEO's uploaded cover
    when one exists (v1.21.0), the shipped one otherwise. It carries no
    prices, so it cannot go stale. */
const COVER = "/api/v1/catalog-cover";
/** Built fresh on every request from the live prices — never a stored file.
    v1.22.0 — the PUBLIC address (a wrangler route hands this exact path to
    the engine): what a customer opens, copies or shares from here carries
    no /api/ in it, per the CEO. The engine serves the same document at both
    addresses, so nothing already shared breaks. */
const PDF = "/catalog.pdf";

/* The three swatches of a shade: the plain colour, the cloth as it drapes, and
   its weave in shade. The drape and the weave are the owner's own swatches made
   grey (public/cloth), coloured here the way the folded pile is. */
const swatch = (tone: string, i: number): React.CSSProperties => ({
  backgroundColor: tone,
  ...(i > 0 && {
    backgroundImage: `url(/cloth/${i === 1 ? "drape" : "weave"}.webp)`, backgroundSize: "100% 100%", backgroundBlendMode: "hard-light",
    /* cloth keeps its colour where it falls into shadow; grey alone would dirty it */
    filter: "saturate(1.35)",
  }),
});

const GRID = "grid gap-x-10 sm:grid-cols-2";

/** One shade on the palette: the model, three swatches of the cloth, its
    name, a word for its tone, and its live price. The row opens the product. */
function Row({ p }: { p: Product }) {
  const { t } = useLang();
  const { shade } = splitName(p.name);
  const was = comparePrice(p);
  const sold = isSoldOut(p);
  const { tone, word } = useCloth(p);
  const colour = tone ?? "var(--color-elfia-mauve)";
  return (
    <Link href={`/p?id=${p.id}`} className="group flex items-center gap-3 border-b border-elfia-line py-3 sm:gap-4">
      <span className="w-14 shrink-0 sm:w-[4.5rem]"><Swatch p={p} plain dim={sold} sizes="90px" /></span>
      <span className="flex shrink-0 gap-1.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="h-9 w-9 rounded-[7px] shadow-[inset_0_0_0_1px_rgb(51_10_15/0.07),0_1px_2px_rgb(51_10_15/0.14)] transition-colors duration-500 sm:h-12 sm:w-12 xl:h-14 xl:w-14"
            style={swatch(colour, i)} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm leading-tight font-bold tracking-wide text-elfia-deeper uppercase group-hover:underline group-hover:underline-offset-4 sm:text-[15px]">
          {shade}
        </span>
        {word && <span className="mt-0.5 block text-[13px] leading-tight text-elfia-body">{t(toneIn(word))}</span>}
        {/* THE LIVE PRICE. This is the whole reason the page was rebuilt. */}
        <span className="mt-1 block text-[13px] font-semibold text-elfia-deep">
          {fmtRM(p.price_cents)}
          {was && <s className="ml-1.5 text-xs font-normal text-elfia-muted">{fmtRM(was)}</s>}
          {sold && <span className="ml-2 text-xs font-normal text-elfia-muted">{t("Habis dijual", "Sold out")}</span>}
        </span>
      </span>
    </Link>
  );
}

export default function Catalog() {
  const { t } = useLang();
  const [products, setProducts] = useState<Product[] | null>(null);
  /* Same refresh signal as every other page: come back to the tab and the
     catalog is priced correctly, without a reload. */
  const refresh = useDataRefresh();

  useEffect(() => {
    void fetch("/api/v1/products")
      .then((r) => r.json())
      /* v1.65.0 — the lookbook is shades; add-ons are offered beside the
         order instead (lib/config.ts → isAddOn). */
      .then((j: { products: Product[] }) => setProducts(shadesOf(j.products)))
      .catch(() => setProducts([]));
  }, [refresh]);

  const all = products ?? [];
  /* Grouped exactly the way the shop groups: the portal names the
     collections, so a collection she invents appears here on its own. */
  /* ELFIA Exclusive is a pick from these same shades: on a palette each shade
     has one row. */
  const groups = collectionsOf(all).filter((g) => g.key !== FEATURED_KEY)
    .map((g) => ({ g, items: all.filter(g.match) }))
    .filter((x) => x.items.length > 0);

  return (
    <main className="bg-elfia-cream px-4 pt-6 pb-12 sm:px-6 lg:px-10">
      <div className="mx-auto w-full max-w-shop">
        {/* ---- cover ---- */}
        {/* Capped on a phone. The cover is a portrait page: at full height it
            is a whole screen of scrolling before a customer reaches a single
            shade, which is the opposite of what a catalog is for. The
            wordmark sits in the middle of the artwork, so cropping from the
            centre keeps it. */}
        <div className="overflow-hidden rounded-2xl ring-1 ring-elfia-line">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={COVER} alt={t("Katalog ELFIA", "ELFIA Catalog")}
            className="h-[42vh] w-full object-cover object-center sm:h-auto sm:max-h-[60vh]"
            loading="eager" />
        </div>

        <div className="mt-6 text-center">
          <p className="text-[11px] font-semibold tracking-[0.28em] text-elfia-rose uppercase">{t("Lookbook", "The lookbook")}</p>
          <h1 className="mt-2 text-3xl font-bold text-elfia-ink sm:text-4xl">{t("Katalog ELFIA", "ELFIA Catalog")}</h1>
          <p className="display mt-1.5 text-xl text-elfia-deep">{t(STORE.tagline)}</p>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-elfia-muted">
            {t("Semua warna kami, dengan harga hari ini — harga di halaman ini terus dari kedai, jadi apa yang anda lihat itulah yang anda bayar.",
              "Every shade we make, with today's prices — this page is priced from the shop itself, so what you see here is what you pay.")}
          </p>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          <Link href="/shop"
            className="inline-flex h-11 items-center bg-elfia-deep px-6 text-sm font-semibold text-white transition-colors hover:bg-elfia-deeper">
            {t("Beli koleksi ini", "Shop the collection")}
          </Link>
          <a href={PDF} target="_blank" rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 border border-elfia-line bg-white px-5 text-sm font-semibold text-elfia-deep transition-colors hover:border-elfia-rose">
            <Icon name="download" size={16} />
            {t("Buka PDF", "Open the PDF")}
          </a>
        </div>
        <p className="mt-2.5 text-center text-[11px] text-elfia-muted">
          {t("PDF ini dibuat baharu setiap kali anda membukanya, jadi harganya sentiasa harga hari ini.",
            "The PDF is built fresh each time you open it, so its prices are always today's.")}
        </p>

        {/* ---- the PDF itself ----
            Only where a browser will actually draw one. `lg:` rather than a
            user-agent sniff: the sizes that render PDFs inline are the sizes
            with a desktop browser behind them, and a media query cannot be
            wrong about what a browser IS the way a sniff can. A phone gets
            the tiles below instead — same products, same live prices — and
            the button above. */}
        <div className="mt-8 hidden lg:block">
          <object data={PDF} type="application/pdf"
            className="h-[80vh] w-full rounded-2xl ring-1 ring-elfia-line"
            aria-label={t("Katalog ELFIA", "ELFIA Catalog")}>
            {/* Drawn only if the browser refuses the object — never instead
                of it, so this is not a second copy competing with the real
                one. */}
            <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl bg-white p-6 text-center">
              <p className="text-sm text-elfia-body">
                {t("Pelayar anda tidak dapat memaparkan PDF di dalam halaman.", "Your browser will not show a PDF inside a page.")}
              </p>
              <a href={PDF} target="_blank" rel="noopener noreferrer"
                className="inline-flex h-11 items-center bg-elfia-deep px-6 text-sm font-semibold text-white">
                {t("Buka dalam tab baharu", "Open it in a new tab")}
              </a>
            </div>
          </object>
        </div>

        {/* ---- the colour palette ---- */}
        <div className="mt-12 text-center">
          <h2 className="text-xl font-bold tracking-[0.1em] text-elfia-deeper uppercase sm:text-2xl">
            {t(<>Palet Warna <span aria-hidden className="hidden sm:inline">•</span> <span className="block sm:inline">Katalog Warna</span></>,
              <>The Color Palette <span aria-hidden className="hidden sm:inline">•</span> <span className="block sm:inline">Shade Catalog</span></>)}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-elfia-body">
            {t("Terokai warna istimewa kami, tona pilihan dan kehalusan kainnya.", "Explore our signature shades, curated tones, and fabric nuances.")}
          </p>
        </div>

        {/* v1.44.0 — skeleton until the first fetch lands: one collection
            section in its own shape — the wordmark-and-rule header, then the
            palette rows (photo, three swatches, name, price). */}
        {products === null && (
          <section className="mt-8" aria-busy="true">
            <div className="flex items-center gap-3">
              <Skel className="h-7 w-32 sm:h-8" />
              <span className="h-px flex-1 border-t border-dashed border-elfia-rose/60" />
              <Skel className="h-3 w-14" />
            </div>
            <div className={`mt-3 ${GRID}`}>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 border-b border-elfia-line py-3 sm:gap-4">
                  <Skel className="h-14 w-14 shrink-0 sm:h-[4.5rem] sm:w-[4.5rem]" />
                  <Skel className="h-9 w-[7.5rem] shrink-0 sm:h-12 sm:w-[9.75rem] xl:h-14 xl:w-[11.25rem]" />
                  <div className="min-w-0 flex-1">
                    <Skel className="h-4 w-3/4" />
                    <Skel className="mt-2 h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {products !== null && groups.length === 0 && (
          <p className="mt-12 text-center text-sm text-elfia-muted">
            {t("Tiada apa-apa di kedai buat masa ini — jenguk semula selepas live akan datang.", "Nothing in the shop just now — check back after the next live.")}
          </p>
        )}

        {groups.map(({ g, items }) => (
          <section key={g.key} className="mt-8">
            {/* The printed catalog's section rule: wordmark, then a dashed
                line running to the edge. */}
            <div className="flex items-center gap-3">
              <h2 className="shrink-0 text-xl font-bold tracking-[0.12em] text-elfia-ink sm:text-2xl">
                {g.label}
              </h2>
              <span className="h-px flex-1 border-t border-dashed border-elfia-rose/60" />
              <span className="shrink-0 text-[11px] text-elfia-muted">
                {t(`${items.length} warna`, `${items.length} shade${items.length === 1 ? "" : "s"}`)}
              </span>
            </div>

            <div className={`mt-3 ${GRID}`}>
              {items.map((p) => <Row key={p.id} p={p} />)}
            </div>

            <div className="mt-6 text-center">
              <Link href={`/shop?c=${g.key}`}
                className="text-xs font-semibold text-elfia-deep underline underline-offset-4">
                {t(`Lihat semua ${g.label}`, `Shop all ${g.label}`)}
              </Link>
            </div>
          </section>
        ))}

        <div className="mt-14 rounded-2xl border border-elfia-line bg-white p-5 text-center">
          <p className="text-sm font-semibold text-elfia-ink">{t("Ada yang berkenan di hati?", "Seen something you like?")}</p>
          <p className="mt-1 text-xs leading-relaxed text-elfia-muted">
            {t("Saiz, jenis kain dan stok terkini ada di halaman setiap produk. Penghantaran ke seluruh Malaysia.",
              "Sizes, materials and what is in stock right now are on each product's own page. Delivery across Malaysia.")}
          </p>
          <Link href="/shop"
            className="mt-4 inline-flex h-11 items-center bg-elfia-deep px-6 text-sm font-semibold text-white transition-colors hover:bg-elfia-deeper">
            {t("Pergi ke kedai", "Go to the shop")}
          </Link>
        </div>
      </div>
    </main>
  );
}

/** A product's own page (v1.67.0), one file for each product in lib/known.json.
    Its name, photo and preview are in the file, for search engines and shared
    links; its price and stock are read live. */
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { collectionLabel, splitName, STORE, type Product } from "@/lib/config";
import { fabricOf } from "@/lib/fabric";
import { known } from "@/lib/known";
import { shadeCard, toneIn } from "@/lib/shade-card";

import { ProductView } from "./../../product";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => known.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = known.find((k) => k.slug === slug);
  if (!p) return {};
  const as = p as unknown as Product, { shade } = splitName(p.name), kind = collectionLabel(as);
  const tone = shadeCard(shade)?.word, cloth = fabricOf(as).slice(0, 2).map(([, v]) => v.ms).join(", ");
  const title = `${shade} ${kind} | ELFIA`;
  const description = `${kind} ELFIA warna ${shade}${tone ? ` (${toneIn(tone).ms.toLowerCase()})` : ""}${cloth ? `, ${cloth}` : ""}. Lihat harga dan stok hari ini, dihantar ke seluruh Malaysia.`;
  /* The light copy that ships with the site, so the preview cannot go missing. */
  const photo = p.image_key?.match(/^products\/(.+)\.\w+$/)?.[1];
  return {
    title, description, alternates: { canonical: `/p/${slug}` },
    openGraph: { title, description, url: `/p/${slug}`, siteName: STORE.name, locale: "ms_MY", type: "website",
      images: photo ? [{ url: `/photos/${photo}-800.webp`, width: 800, height: 1000, alt: title }] : ["/brand/share.jpg"] },
  };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const p = known.find((k) => k.slug === slug);
  if (!p) notFound();
  return <ProductView id={p.id} known={p} />;
}

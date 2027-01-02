import type { MetadataRoute } from "next";

import { STORE } from "@/lib/config";
import { known } from "@/lib/known";

export const dynamic = "force-static";

/* v1.67.0 — and every product that has an address of its own (lib/known.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/shop", "/quick", "/categories", "/catalog", "/track", "/about", "/contact", "/shipping", "/refund", "/terms", "/privacy", ...known.map((p) => `/p/${p.slug}`)]
    .map((page) => ({ url: `${STORE.url}${page || "/"}` }));
}

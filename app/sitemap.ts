import type { MetadataRoute } from "next";

import { STORE } from "@/lib/config";

export const dynamic = "force-static";

/* Products are found through the links on /shop: they change in the portal,
   so a list built into the site would go stale. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/shop", "/quick", "/categories", "/catalog", "/track", "/about", "/contact", "/shipping", "/refund", "/terms", "/privacy"]
    .map((page) => ({ url: `${STORE.url}${page || "/"}` }));
}

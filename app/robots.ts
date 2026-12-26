import type { MetadataRoute } from "next";

import { STORE } from "@/lib/config";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/order"] }, sitemap: `${STORE.url}/sitemap.xml` };
}

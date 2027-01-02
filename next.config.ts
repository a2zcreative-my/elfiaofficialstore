import path from "path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  reactStrictMode: true,
  /* v1.67.0 — the footer's year, fixed when the site is built. Worked out in the
     browser it was 2026 in the file and 2027 on the phone, and from 1 January
     React threw away every page it opened and drew it again. */
  env: { BUILD_YEAR: String(new Date().getFullYear()) },
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;

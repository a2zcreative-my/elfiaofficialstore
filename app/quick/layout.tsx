import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Quick order — ELFIA OFFICIAL STORE",
  description: "Every ELFIA shade on one screen. Tap the ones you want and check out.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

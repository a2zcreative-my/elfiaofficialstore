import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Jejak pesanan anda — ELFIA OFFICIAL STORE",
  description: "Cari pesanan ELFIA anda dan lihat di mana bungkusan anda berada.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

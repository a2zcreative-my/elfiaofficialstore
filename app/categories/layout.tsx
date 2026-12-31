import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Koleksi — ELFIA OFFICIAL STORE",
  description: "Lihat koleksi bawal dan shawl ELFIA dan cari warna anda.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Bawal dan shawl — ELFIA OFFICIAL STORE",
  description: "Lihat warna ELFIA ini dengan lebih dekat, bersama harga dan stok hari ini. Pesan terus, dihantar ke seluruh Malaysia.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

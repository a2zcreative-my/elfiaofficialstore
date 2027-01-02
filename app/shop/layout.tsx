import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: TITLES["/shop"].ms,
  description: "Semua tudung bawal dan shawl chiffon ELFIA dengan harga dan stok hari ini. Pesan terus, dihantar ke seluruh Malaysia.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

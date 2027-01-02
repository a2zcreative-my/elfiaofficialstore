import type { Metadata } from "next";

import { TITLES } from "@/lib/titles";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: TITLES["/quick"].ms,
  description: "Semua warna ELFIA dalam satu skrin. Tekan yang anda mahu dan terus buat pesanan.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

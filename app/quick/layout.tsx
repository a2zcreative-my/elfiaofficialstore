import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Pesanan pantas — ELFIA OFFICIAL STORE",
  description: "Semua warna ELFIA dalam satu skrin. Tekan yang anda mahu dan terus buat pesanan.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

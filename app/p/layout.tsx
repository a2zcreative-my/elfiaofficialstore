import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Bawal and shawls — ELFIA OFFICIAL STORE",
  description: "See this ELFIA shade up close, with its price and stock today. Order direct, delivered across Malaysia.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

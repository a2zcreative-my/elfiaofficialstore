import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Collections — ELFIA OFFICIAL STORE",
  description: "Browse ELFIA bawal and shawl collections and find your shade.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

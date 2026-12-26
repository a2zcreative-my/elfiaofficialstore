import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Your account — ELFIA OFFICIAL STORE",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

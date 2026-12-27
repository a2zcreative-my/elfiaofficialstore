import type { Metadata } from "next";

/* The page runs in the browser, and Next reads metadata only from server files. */
export const metadata: Metadata = {
  title: "Track your order — ELFIA OFFICIAL STORE",
  description: "Find your ELFIA order and see where your parcel is.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

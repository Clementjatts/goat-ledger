import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Share cards",
  description: "Square stat cards with The GOAT Ledger, the source, and the data date printed on them.",
  alternates: { canonical: "/cards/" },
  openGraph: { url: `${SITE_URL}/cards/` },
};

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

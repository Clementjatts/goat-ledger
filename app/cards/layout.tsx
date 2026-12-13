import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Share cards",
  description: "Stat cards with The GOAT Ledger, the source, and the data date printed on them.",
  alternates: { canonical: "/cards/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/cards/` },
}, "goals", "Top-level career goals. Ronaldo and Messi. The GOAT Ledger.");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

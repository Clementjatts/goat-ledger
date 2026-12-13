import type { Metadata } from "next";
import type { ReactNode } from "react";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "Records",
  description: "Record lines from the Wikipedia career-achievements articles, with media listicles left out.",
  alternates: { canonical: "/records/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/records/` },
}, "appearances", "Top-level appearances. Ronaldo and Messi. The GOAT Ledger.");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}

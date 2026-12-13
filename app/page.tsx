import type { Metadata } from "next";
import { HomeView } from "@/components/HomeView";
import { withCard } from "@/lib/share-meta";
import { OG_DEFAULTS, SITE_URL } from "@/lib/site";

export const metadata: Metadata = withCard({
  title: "The GOAT Ledger",
  alternates: { canonical: "/" },
  openGraph: { ...OG_DEFAULTS, url: `${SITE_URL}/` },
}, "goals", "Top-level career goals. Ronaldo 989, Messi 937. The GOAT Ledger.");

export default function Page() {
  return <HomeView />;
}
